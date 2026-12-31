// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import java.util.*;

/**
 * Цифрові рації: розпізнає DMR, D-STAR, YSF, NXDN, P25, dPMR і TETRA та читає відкриті службові дані.
 * Голос не розкодовує, шифрування не обходить. Вхід: частотний детектор 48 кГц і комплексний канал 240 кГц (для TETRA).
 */
class Dig {
  interface Out { void put(String s); }
  final Out out; volatile String type; long n; static final int R = 1 << 16;
  Dig(Out o) { out = o; for (String[] p : P) pats.add(new Pat(p)); }

  // ---------- фільтри й пошук синхрослів ----------
  static final class Flt { final float[] h, z, r = new float[R]; int p; Flt(float[] h) { this.h = h; z = new float[2 * h.length]; } void put(float x, long n) { int m = h.length; z[p] = z[p + m] = x; if (++p == m) p = 0; float s = 0; for (int i = 0; i < m; i++) s += h[i] * z[p + i]; r[(int) (n & R - 1)] = s; } }
  /** Корінь із піднятого косинуса, α = 0,2. */
  static float[] rrc(int sps) { int m = 8 * sps + 1; float[] h = new float[m]; double a = .2, s = 0; for (int i = 0; i < m; i++) { double t = (i - m / 2) / (double) sps, v; if (Math.abs(t) < 1e-9) v = 1 - a + 4 * a / Math.PI; else if (Math.abs(Math.abs(4 * a * t) - 1) < 1e-6) v = a / Math.sqrt(2) * ((1 + 2 / Math.PI) * Math.sin(Math.PI / 4 / a) + (1 - 2 / Math.PI) * Math.cos(Math.PI / 4 / a)); else v = (Math.sin(Math.PI * t * (1 - a)) + 4 * a * t * Math.cos(Math.PI * t * (1 + a))) / (Math.PI * t * (1 - 16 * a * a * t * t)); h[i] = (float) v; s += v; } for (int i = 0; i < m; i++) h[i] /= s; return h; }
  final Flt f10 = new Flt(rrc(10)), f20 = new Flt(rrc(20)), fd = new Flt(SdrLink.fir(31, 3000 / 48000.0));
  static final int DB = 0, DM = 1, D1 = 2, D2 = 3, P25 = 4, YSF = 5, NX4 = 6, NX9 = 7, DP1 = 8, DP2 = 9, DSH = 10, DSV = 11;
  /** Синхрослово (hex або біти), вид, 1 — голос, 0 — дані. */
  static final String[][] P = {{"755FD7DF75F7", "0", "1"}, {"DFF57D75DF5D", "0", "0"}, {"7F7D5DD57DFD", "1", "1"}, {"D5D7F77FD757", "1", "0"}, {"5D577F7757FF", "2", "1"}, {"F7FDD5DDFD55", "2", "0"}, {"7DFFD5F55D5F", "3", "1"}, {"D7557F5FF7F5", "3", "0"}, {"5575F5FF77FF", "4", "0"}, {"D471C9634D", "5", "0"}, {"CDF59", "6", "0"}, {"CDF59", "7", "0"}, {"57FF5F75D577", "8", "0"}, {"5FF77D", "9", "0"}, {"b1010101010111011001010000", "10", "0"}, {"b101010101011010001101000", "11", "0"}};
  final class Pat { final int kind, sps, len; final boolean voice; final Flt f; final double[] q; double pm, qq, thr, best; long at = -1; double ba, bd;
    Pat(String[] p) { kind = Integer.parseInt(p[1]); voice = p[2].equals("1"); boolean b2 = p[0].charAt(0) == 'b'; sps = kind == NX4 || kind == DP1 || kind == DP2 ? 20 : 10; f = b2 ? fd : sps == 20 ? f20 : f10; StringBuilder s = new StringBuilder(); if (b2) s.append(p[0].substring(1)); else for (char c : p[0].toCharArray()) s.append(Integer.toBinaryString(16 | Character.digit(c, 16)).substring(1));
      len = b2 ? s.length() : s.length() / 2; q = new double[len]; for (int i = 0; i < len; i++) { q[i] = b2 ? s.charAt(i) == '1' ? 1 : -1 : LV[(s.charAt(2 * i) - '0') * 2 + s.charAt(2 * i + 1) - '0']; pm += q[i] / len; } for (int i = 0; i < len; i++) { q[i] -= pm; qq += q[i] * q[i]; } thr = len < 11 ? .96 : len < 15 ? .93 : len < 22 ? .9 : .87; }
    void test() {
      double c = 0, s = 0, e = 0; for (int i = 0; i < len; i++) { double x = f.r[(int) (n - (long) (len - 1 - i) * sps & R - 1)]; c += q[i] * x; s += x; e += x * x; } double v = e - s * s / len, ro = v > 1e-12 ? c / Math.sqrt(qq * v) : 0; if (kind >= DSH) { if (ro < 0 && -ro > ro) ro = -ro; }
      if (ro > thr && ro > best) { best = ro; at = n; ba = c / qq; bd = s / len - ba * pm; } if (at >= 0 && n - at >= sps / 2) { long a = at; at = -1; best = 0; fire(this, new Cx(f, a, sps, ba, bd)); }
    } }
  static final int[] LV = {1, 3, -1, -3}; final List<Pat> pats = new ArrayList<>();
  /** Місце в записі: s — останній символ синхрослова, a і d — масштаб і зсув. */
  static final class Cx { final Flt f; final long s; final int sps; final double a, d; Cx(Flt f, long s, int p, double a, double d) { this.f = f; this.s = s; sps = p; this.a = a; this.d = d; }
    double at(int k) { return (f.r[(int) (s + (long) k * sps & R - 1)] - d) / a; }
    /** Біти символів k…k+c−1, рахуючи від останнього символу синхрослова. */
    int[] bits(int k, int c) { int[] o = new int[2 * c]; for (int i = 0; i < c; i++) { double v = at(k + i); o[2 * i] = v < 0 ? 1 : 0; o[2 * i + 1] = Math.abs(v) > 2 ? 1 : 0; } return o; } }
  static final class Job { final long due; final Runnable r; Job(long d, Runnable r) { due = d; this.r = r; } }
  final PriorityQueue<Job> jobs = new PriorityQueue<>((a, b) -> Long.compare(a.due, b.due)); void later(Cx c, int k, Runnable r) { jobs.add(new Job(c.s + (long) k * c.sps + 1, r)); }
  // ---------- пейджери POCSAG: лише сам факт і швидкість, без повідомлень ----------
  static final int[] PR = {512, 1200, 2400}; static final double[] PQ = new double[32]; static double PM; static { for (int i = 0; i < 32; i++) { PQ[i] = (0x7CD215D8 >>> 31 - i & 1) == 1 ? 1 : -1; PM += PQ[i] / 32; } for (int i = 0; i < 32; i++) PQ[i] -= PM; } final long[] pAt = {-1, -1, -1};
  /** Синхрослово має повторитися рівно через ціле число пачок по 544 біти. */
  void pager() { for (int k = 0; k < 3; k++) { double st = 48000.0 / PR[k], c = 0, s = 0, e = 0; for (int i = 0; i < 32; i++) { double x = fd.r[(int) (n - Math.round((31 - i) * st) & R - 1)]; c += PQ[i] * x; s += x; e += x * x; } double v = e - s * s / 32; if (v < 1e-9 || Math.abs(c) < .88 * Math.sqrt(32 * (1 - PM * PM) * v) || pAt[k] >= 0 && n - pAt[k] < 200) continue; double g = (n - pAt[k]) / (st * 544), m = Math.rint(g); if (pAt[k] >= 0 && m > 0 && m < 9 && Math.abs(g - m) * 544 < .7) say("POCSAG", "|w=" + PR[k]); pAt[k] = n; } }
  void put(double d) {
    float x = (float) d; f10.put(x, n); f20.put(x, n); fd.put(x, n); if (n > 600) for (int i = 0; i < pats.size(); i++) pats.get(i).test(); if (n > 3100 && (n & 3) == 0) pager(); while (!jobs.isEmpty() && jobs.peek().due <= n) jobs.poll().r.run(); n++;
  }
  static int val(int[] b, int o, int c) { int v = 0; for (int i = 0; i < c; i++) v = v << 1 | b[o + i]; return v; }
  static String call(byte[] b, int o, int c) { StringBuilder s = new StringBuilder(); for (int i = 0; i < c; i++) { int x = b[o + i] & 127; s.append(x >= 'a' && x <= 'z' ? (char) (x - 32) : x >= 'A' && x <= 'Z' || x >= '0' && x <= '9' || x == '/' || x == '-' || x == '*' || x == '#' ? (char) x : ' '); } return s.toString().trim().replaceAll(" +", " "); }
  String last = ""; long lastAt = -99999;
  /** Однакові повідомлення шлемо не частіше ніж раз на 0,7 с. */
  void say(String t, String s) { type = t; String m = t + s; if (m.equals(last) && n - lastAt < 33600) return; last = m; lastAt = n; out.put(m); }

  void fire(Pat p, Cx c) {
    switch (p.kind) {
      case DB: case DM: case D1: case D2: if (p.voice) { sup(p, c); } else later(c, 55, () -> data(p, c)); break;
      case P25: later(c, 34, () -> p25(c)); break;
      case YSF: later(c, 461, () -> ysf(c)); break;
      case NX4: case NX9: later(c, 39, () -> nxdn(p, c)); break;
      case DP1: case DP2: dpmr(c); break;
      case DSH: later(c, 661, () -> dstar(c)); break;
      case DSV: if (every(ds, c.s, 20160, 1, 6)) say("D-STAR", ""); break;
    }
  }
  /** Чи було таке саме синхрослово рівно на k·step раніше. */
  static boolean every(ArrayDeque<Long> h, long s, int step, int need, int max) { int k = 0; for (long x : h) { long d = s - x, m = Math.round(d / (double) step); if (m > 0 && m <= max && Math.abs(d - m * step) <= 4) k++; } h.add(s); if (h.size() > 12) h.poll(); return k >= need; }
  final ArrayDeque<Long> ds = new ArrayDeque<>(), dp = new ArrayDeque<>(), n4 = new ArrayDeque<>(), n9 = new ArrayDeque<>();

  // ---------- DMR (ETSI TS 102 361-1) ----------
  static final int[] QR = {0x804F, 0x411E, 0x21B7, 0x11E2, 0x09C9, 0x04E5, 0x0273}, GO = {0x803DA, 0x40D99, 0x206CD, 0x10367, 0x08DC6, 0x04A97, 0x0293E, 0x018EB};
  static int near(int v, int[] g, int k, int len, int max) { for (int i = 0; i < 1 << k; i++) { int c = 0; for (int j = 0; j < k; j++) if ((i >> k - 1 - j & 1) == 1) c ^= g[j]; if (Integer.bitCount(c ^ v) <= max) return i; } return -1; }
  /** Слот: у ретранслятора він записаний у CACH перед пакетом, у прямому режимі — у самому синхрослові. */
  int slot(Pat p, Cx c) { if (p.kind == D1) return 1; if (p.kind == D2) return 2; if (p.kind != DB) return 0; int[] b = c.bits(-89, 12); int at = b[0], tc = b[4], l1 = b[8], l0 = b[12], h2 = b[14], h1 = b[18], h0 = b[22], s = (at ^ tc ^ l1 ^ h2) << 2 | (tc ^ l1 ^ l0 ^ h1) << 1 | at ^ tc ^ l0 ^ h0; if (s == 7) tc ^= 1; return tc + 1; }
  String how(Pat p) { return "|m=" + (p.kind == DB ? "r" : "s"); }
  final int[] ccN = new int[16];
  void data(Pat p, Cx c) {
    int[] a = c.bits(-28, 5), b = c.bits(1, 5); int t = near(val(a, 0, 10) << 10 | val(b, 0, 10), GO, 8, 20, 3); if (t < 0) return; int col = t >> 4, dt = t & 15, sl = slot(p, c); if (dt > 11) return; ccN[col]++; if (dt == 9) { if (ccN[col] > 1) say("DMR", how(p) + "|cc=" + col); return; }
    int[] r = new int[196]; System.arraycopy(c.bits(-77, 49), 0, r, 0, 98); System.arraycopy(c.bits(6, 49), 0, r, 98, 98); int[] o = dt == 0 || dt == 1 || dt == 2 || dt == 3 || dt == 6 ? bptc(r) : null; String h = how(p) + "|cc=" + col + (sl > 0 ? "|sl=" + sl : "");
    if (o != null) { byte[] y = new byte[12]; for (int i = 0; i < 12; i++) y[i] = (byte) val(o, 8 * i, 8);
      if (dt == 1 || dt == 2) { int m = dt == 1 ? 0x96 : 0x99; for (int i = 9; i < 12; i++) y[i] ^= m; if (rs(y)) { String l = lc(y); say("DMR", h + (l == null ? "" : l) + (dt == 1 ? "|v=1" : "|v=0")); return; } }
      else { int m = dt == 3 ? 0xA5A5 : dt == 6 ? 0xCCCC : 0x6969; if ((crc(y, 10) ^ m) == ((y[10] & 255) << 8 | y[11] & 255)) { if (dt == 0) { say("DMR", h + "|e=1"); return; } int op = y[0] & 63; if (dt == 6 && (y[0] & 15) != 13) { say("DMR", h + "|d=1" + ids(y, 2, 5, (y[0] & 128) != 0)); return; } if (dt == 3 && y[1] == 0 && (op == 4 || op == 5)) { say("DMR", h + ids(y, 4, 7, false)); return; } if (dt == 3 && y[1] == 0 && op == 61) { say("DMR", h + "|d=1" + ids(y, 4, 7, (y[2] & 64) != 0)); return; } say("DMR", h); return; } } }
    if (ccN[col] > 1) say("DMR", h);
  }
  static int crc(byte[] b, int c) { int k = 0; for (int i = 0; i < c; i++) { k ^= (b[i] & 255) << 8; for (int j = 0; j < 8; j++) k = (k & 0x8000) != 0 ? k << 1 ^ 0x1021 : k << 1; k &= 0xFFFF; } return k ^ 0xFFFF; }
  static int id(byte[] y, int o) { return (y[o] & 255) << 16 | (y[o + 1] & 255) << 8 | y[o + 2] & 255; }
  static String ids(byte[] y, int d, int s, boolean g) { return "|src=" + id(y, s) + "|dst=" + id(y, d) + "|g=" + (g ? 1 : 0); }
  static String lc(byte[] y) { int f = y[0] & 63; return f != 0 && f != 3 ? null : ids(y, 3, 6, f == 0) + ((y[0] & 128) != 0 || (y[2] & 64) != 0 ? "|e=1" : "") + ((y[2] & 128) != 0 ? "|sos=1" : ""); }
  /** Блок BPTC(196,96): рядки Геммінга (15,11), стовпці (13,9). */
  static int[] bptc(int[] r) {
    int[] d = new int[196]; for (int a = 0; a < 196; a++) d[a] = r[a * 181 % 196]; boolean fix = true;
    for (int k = 0; k < 6 && fix; k++) { fix = false; for (int c = 0; c < 15; c++) fix |= ham(d, c + 1, 15, H13, 9, 4); for (int y = 0; y < 9; y++) fix |= ham(d, y * 15 + 1, 1, H15, 11, 4); } if (fix) return null;
    int[] o = new int[96]; int j = 0; for (int y = 0; y < 9; y++) for (int x = y == 0 ? 3 : 0; x < 11; x++) o[j++] = d[y * 15 + 1 + x]; return j == 96 ? o : null;
  }
  /** Перевірні суми: біт i маски — розряд даних i. */
  static final int[] H15 = m("0123578", "1234689", "234579a", "012467a"), H13 = m("01356", "012467", "0123578", "02458"), H16 = m("0123578", "1234689", "234579a", "012467a", "025689a");
  static int[] m(String... s) { int[] r = new int[s.length]; for (int i = 0; i < r.length; i++) for (char c : s[i].toCharArray()) r[i] |= 1 << Character.digit(c, 16); return r; }
  static int syn(int[] d, int o, int st, int[] h, int k) { int v = 0; for (int i = 0; i < k; i++) if (d[o + i * st] == 1) v |= 1 << i; int s = 0; for (int j = 0; j < h.length; j++) if ((Integer.bitCount(v & h[j]) & 1) != d[o + (k + j) * st]) s |= 1 << j; return s; }
  /** Виправляє один біт; true, якщо щось змінено. */
  static boolean ham(int[] d, int o, int st, int[] h, int k, int r) { int s = syn(d, o, st, h, k); if (s == 0) return false; for (int i = 0; i < k + r; i++) { int q = 0; if (i < k) { for (int j = 0; j < r; j++) q |= (h[j] >> i & 1) << j; } else q = 1 << i - k; if (q == s) { d[o + i * st] ^= 1; return true; } } return false; }
  static int mul(int a, int b) { int r = 0; for (; b > 0; b >>= 1) { if ((b & 1) != 0) r ^= a; a = a << 1 ^ ((a & 128) != 0 ? 0x11D : 0); } return r; }
  /** Рід-Соломон (12,9): три синдроми мають бути нульові. */
  static boolean rs(byte[] y) { for (int k = 0, a = 2; k < 3; k++, a = mul(a, 2)) { int s = 0; for (int i = 0; i < 12; i++) s = mul(s, a) ^ y[i] & 255; if (s != 0) return false; } return true; }
  /** Голосовий надкадр: у пакетах B–E посередині лежать Color Code і частини відомостей про виклик. */
  void sup(Pat p, Cx a) {
    final int sl = slot(p, a); final int[] raw = new int[128], st = {0, -1, 0}; // st: наступна частина, Color Code, скільки пакетів із позначкою шифрування
    for (int i = 1; i < 6; i++) { final int k = i; Cx c = new Cx(a.f, a.s + 2880L * i, 10, a.a, a.d); later(c, 1, () -> {
      int[] b = c.bits(-23, 24); int e = near(val(b, 0, 8) << 8 | val(b, 40, 8), QR, 7, 16, 2); if (e < 0) return; int col = e >> 3, pi = e >> 2 & 1, ls = e & 3; st[2] += pi; if (st[1] < 0) st[1] = col; else if (st[1] == col) say("DMR", how(p) + "|cc=" + col + (sl > 0 ? "|sl=" + sl : "") + (st[2] > 1 ? "|e=1" : "") + "|v=1");
      if (ls == 1) st[0] = 0; else if (ls == 0) return; if (st[0] > 3) return; System.arraycopy(b, 8, raw, 32 * st[0]++, 32); if (ls != 2 || st[0] != 4) return;
      int[] d = new int[128]; for (int x = 0, y = 0; x < 128; x++) { d[y] = raw[x]; y += 16; if (y > 127) y -= 127; } for (int y = 0; y < 7; y++) { ham(d, 16 * y, 1, H16, 11, 5); if (syn(d, 16 * y, 1, H16, 11) != 0) return; } for (int x = 0; x < 16; x++) { int v = 0; for (int y = 0; y < 8; y++) v ^= d[16 * y + x]; if (v != 0) return; }
      int[] o = new int[72]; int j = 0, cs = 0; for (int y = 0; y < 7; y++) { for (int x = 0; x < (y < 2 ? 11 : 10); x++) o[j++] = d[16 * y + x]; if (y > 1) cs = cs << 1 | d[16 * y + 10]; } byte[] z = new byte[9]; int t = 0; for (int x = 0; x < 9; x++) { z[x] = (byte) val(o, 8 * x, 8); t += z[x] & 255; } if (t % 31 != cs) return; String l = lc(z); if (l != null) say("DMR", how(p) + "|cc=" + st[1] + (sl > 0 ? "|sl=" + sl : "") + l + "|v=1");
    }); }
  }

  // ---------- P25, dPMR, NXDN ----------
  int nac = -1, ran = -1;
  /** NAC показуємо, коли він прочитався однаково двічі. */
  void p25(Cx c) { int[] b = c.bits(1, 8); int v = val(b, 0, 12), du = val(b, 12, 4); if ((0x94A9 >> du & 1) == 0) return; if (v == nac) say("P25", "|nac=" + String.format("%03X", v)); nac = v; }
  void dpmr(Cx c) { if (every(dp, c.s, 7680, 2, 8)) say("dPMR", ""); }
  static final int[] SCR = {0x00, 0x00, 0x00, 0x82, 0xA0, 0x88, 0x8A, 0x00, 0xA2, 0xA8, 0x82, 0x8A};
  static final int[] G5 = {0x13, 0x1D}, G3 = {7, 5};
  void nxdn(Pat p, Cx c) {
    int[] b = c.bits(-9, 48); for (int i = 0; i < 96; i++) b[i] ^= SCR[i >> 3] >> 7 - (i & 7) & 1; int one = 0, l = 0; for (int i = 0; i < 8; i++) { l = l << 1 | b[20 + 2 * i]; one += b[21 + 2 * i]; } if (one < 7) return;
    boolean x = every(p.kind == NX4 ? n4 : n9, c.s, 192 * p.sps, 2, 6); int[] s = new int[72]; Arrays.fill(s, -1); int j = 0; for (int i = 0; i < 60; i++) { if (j % 6 == 5) j++; s[j++] = b[36 + i / 12 + i % 12 * 5]; } String r = "";
    int[] o = vit(s, G5, 5); int k = 0x3F; for (int i = 0; i < 26; i++) { int q = o[i] ^ k >> 5 & 1; k = k << 1 & 63; if (q == 1) k ^= 0x27; } if (k == val(o, 26, 6)) { int v = val(o, 2, 6); if (v == ran) r = "|ran=" + v; ran = v; } if (x) say("NXDN", "|w=" + (p.kind == NX4 ? 48 : 96) + r);
  }
  /** Вітербі зі швидкістю 1/2, починає й закінчує в нулі; −1 — вилучений біт. Старший розряд полінома — найновіший біт. */
  static int[] vit(int[] s, int[] g, int K) {
    int S = 1 << K - 1, N = s.length / 2; int[] m = new int[S], w = new int[S]; Arrays.fill(m, 9999); m[0] = 0; byte[][] tr = new byte[N][S];
    for (int i = 0; i < N; i++) { Arrays.fill(w, 99999); for (int q = 0; q < S; q++) for (int u = 0; u < 2; u++) { int r = u << K - 1 | q, c = m[q]; for (int j = 0; j < 2; j++) if (s[2 * i + j] >= 0 && (Integer.bitCount(r & g[j]) & 1) != s[2 * i + j]) c++; int t = r >> 1; if (c < w[t]) { w[t] = c; tr[i][t] = (byte) (r & 1); } } int[] t = m; m = w; w = t; }
    int q = 0; for (int i = 1; i < S; i++) if (m[i] < m[q]) q = i; int[] o = new int[N]; for (int i = N - 1; i >= 0; i--) { o[i] = q >> K - 2; q = q << 1 & S - 1 | tr[i][q]; } return o;
  }

  // ---------- YSF ----------
  static final int[] WH = {0x93, 0xD7, 0x51, 0x21, 0x9C, 0x2F, 0x6C, 0xD0, 0xEF, 0x0F, 0xF8, 0x3D, 0xF1, 0x73, 0x20, 0x94, 0xED, 0x1E, 0x7C, 0xD8};
  /** Переставлені по w у рядку дибіти → байти з правильною контрольною сумою або null. */
  static byte[] ysfBlock(int[] b, int w, int bytes, boolean gol) { int[] s = new int[40 * w]; for (int i = 0; i < 20 * w; i++) { int k = i % w * 20 + i / w; s[2 * i] = b[2 * k]; s[2 * i + 1] = b[2 * k + 1]; } int[] o = vit(s, G5, 5); byte[] r = new byte[bytes]; for (int i = 0; i < 8 * bytes; i++) { int k = gol ? i / 12 * 24 + i % 12 : i; if (o[k] == 1) r[i >> 3] |= 128 >> (i & 7); } return crc(r, bytes - 2) == ((r[bytes - 2] & 255) << 8 | r[bytes - 1] & 255) ? r : null; }
  String yc = "", yd = "", yr = "";
  void ysf(Cx c) {
    byte[] f = ysfBlock(c.bits(1, 100), 5, 6, true); if (f == null) return; int fi = f[0] >> 6 & 3, fn = f[1] >> 3 & 7, dt = f[2] & 3, dg = f[3] & 127; if (fi == 0) yc = yd = yr = "";
    if (fi != 1 || dt == 0) { int[] a = new int[360]; for (int k = 0; k < 2; k++) { for (int i = 0; i < 5; i++) System.arraycopy(c.bits(101 + 72 * i + 36 * k, 36), 0, a, 72 * i, 72); byte[] y = ysfBlock(a, 9, 22, false); if (y == null) { if (fi == 1) break; continue; } for (int i = 0; i < 20; i++) y[i] ^= WH[i]; if (fi != 1 && k == 0 || fi == 1 && fn == 0) { yd = call(y, 0, 10); yc = call(y, 10, 10); } else if (fi != 1 || fn == 1) yr = call(y, 0, 10); if (fi == 1) break; } }
    else if (dt == 2) { int[] a = new int[200]; for (int i = 0; i < 5; i++) System.arraycopy(c.bits(101 + 72 * i, 20), 0, a, 40 * i, 40); byte[] y = ysfBlock(a, 5, 12, false); if (y != null) { for (int i = 0; i < 10; i++) y[i] ^= WH[i]; String s = call(y, 0, 10); if (fn == 0) yd = s; else if (fn == 1) yc = s; else if (fn == 2) yr = s; } }
    say("YSF", "|w=" + (fi == 1 && dt == 1 ? "дані" : dt == 3 ? "VW" : "DN") + (dg > 0 ? "|dg=" + dg : "") + (yc.isEmpty() ? "" : "|src=" + yc) + (yd.isEmpty() || yd.startsWith("*") ? "" : "|dst=" + yd) + (yr.isEmpty() ? "" : "|rpt=" + yr) + (fi == 2 ? "|v=0" : "|v=1"));
  }

  // ---------- D-STAR ----------
  void dstar(Cx c) {
    for (int inv = 0; inv < 2; inv++) { int[] s = new int[660]; for (int i = 0, k = 0, r = 127; i < 660; i++) { int q = (r >> 6 ^ r >> 3) & 1; r = r << 1 & 127 | q; s[k] = (c.at(i + 1) > 0 ? 1 : 0) ^ q ^ inv; k += 24; if (k >= 672) k -= 671; else if (k >= 660) k -= 647; }
      int[] o = vit(s, G3, 3); byte[] b = new byte[41]; for (int i = 0; i < 328; i++) if (o[i] == 1) b[i >> 3] |= 1 << (i & 7); int k = 0xFFFF; for (int i = 0; i < 39; i++) { k ^= b[i] & 255; for (int j = 0; j < 8; j++) k = (k & 1) != 0 ? k >> 1 ^ 0x8408 : k >> 1; } k ^= 0xFFFF; if (k != ((b[40] & 255) << 8 | b[39] & 255)) continue;
      String m2 = call(b, 35, 4); say("D-STAR", "|src=" + call(b, 27, 8) + (m2.isEmpty() ? "" : "/" + m2) + "|dst=" + call(b, 19, 8) + "|rpt=" + call(b, 11, 8) + "|v=1"); return; }
  }

  // ---------- TETRA (π/4-DQPSK, 18 000 символів/с) ----------
  final SdrLink.Dec td = new SdrLink.Dec(SdrLink.fir(91, 11000 / 240000.0), 5); final float[] hr = new float[4], hi = new float[4]; double tp; final float[] tr = new float[64], ti = new float[64], zr = new float[2], zi = new float[2]; long tn;
  static final String[] TS = {"1101000011101001110100", "0111101001000011011110", "1011011100000110101101", "11000001100111001110100111000001100111"}; final ArrayDeque<Long> tq = new ArrayDeque<>(); long tLast = -9; boolean tSync;
  static final float[][] TR = new float[4][], TI = new float[4][]; static { double[] a = {.25, .75, -.25, -.75}; for (int i = 0; i < 4; i++) { int l = TS[i].length() / 2; TR[i] = new float[l]; TI[i] = new float[l]; for (int j = 0; j < l; j++) { double v = Math.PI * a[(TS[i].charAt(2 * j) - '0') * 2 + TS[i].charAt(2 * j + 1) - '0']; TR[i][j] = (float) Math.cos(v); TI[i][j] = (float) Math.sin(v); } } }
  void iq(float r, float i) {
    if (!td.put(r, i)) return; for (int k = 0; k < 3; k++) { hr[k] = hr[k + 1]; hi[k] = hi[k + 1]; } hr[3] = td.re; hi[3] = td.im; tp -= 1; while (tp < 0) { double x = tp + 1; tet(cub(hr, x), cub(hi, x)); tp += 4 / 3.0; }
  }
  static float cub(float[] y, double x) { double a = y[1], b = (y[2] - y[0]) / 2, c = y[0] - 2.5 * y[1] + 2 * y[2] - .5 * y[3], d = (y[3] - y[0]) / 2 + 1.5 * (y[1] - y[2]); return (float) (a + x * (b + x * (c + x * d))); }
  /** 36 кГц, два відліки на символ: порівнюємо стрибки фази з навчальними послідовностями, які йдуть кожні 255 символів. */
  void tet(float r, float i) {
    int o = (int) (tn & 1); double a = r * zr[o] + i * zi[o], b = i * zr[o] - r * zi[o], m = Math.hypot(a, b) + 1e-20; zr[o] = r; zi[o] = i; int p = (int) (tn & 63); tr[p] = (float) (a / m); ti[p] = (float) (b / m);
    for (int k = 0; k < 4; k++) { float[] x = TR[k], y = TI[k]; int l = x.length; double c = 0, s = 0; for (int j = 0; j < l; j++) { int q = p - 2 * (l - 1 - j) & 63; c += tr[q] * x[j] + ti[q] * y[j]; s += ti[q] * x[j] - tr[q] * y[j]; } if (Math.hypot(c, s) < l * (l > 11 ? .8 : .86) || Math.abs(s) > c || tn - tLast < 3) continue; tLast = tn; if (k == 3) tSync = true; int h = 0; for (long z : tq) { long d = tn - z, e = Math.round(d / 510.0); if (e > 0 && e < 80 && Math.abs(d - e * 510) <= 1) h++; } tq.add(tn); if (tq.size() > 24) tq.poll(); if (h > 3) say("TETRA", "|m=" + (tSync ? "r" : "s")); }
    tn++;
  }
}
