// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md. Пошук Mode S за принципом dump1090 (BSD, Salvatore Sanfilippo)
package ua.ham.repeaters;

import java.util.*;

/** Декодери для SdrLink: літаки (Mode S), кораблі (AIS), датчики 433 МГц, RDS, тони CTCSS/DCS. Перевірка й розбір змісту — у JavaScript. */
class SdrDec {
  interface Out { void msg(String kind, String val); }
  static String hex(byte[] b, int n) { StringBuilder s = new StringBuilder(); for (int i = 0; i < n; i++) s.append(String.format("%02x", b[i])); return s.toString(); }

  // ---------- літаки: Mode S / ADS-B, 1090 МГц, 2 млн відліків/с. Пошук преамбули й виправлення фази — за принципом dump1090 (Salvatore Sanfilippo, BSD) ----------
  static class Adsb {
    static final int FULL = 16 + 224; final Out o; float[] m = new float[70000]; int n; long total, bad; final Map<Integer, Long> known = new HashMap<>(); final float[] w = new float[FULL + 2];
    static final float[] MAG = new float[65536]; static { for (int i = 0; i < 65536; i++) { double a = (i >> 8) - 127.4, b = (i & 255) - 127.4; MAG[i] = (float) Math.sqrt(a * a + b * b); } }
    Adsb(Out o) { this.o = o; }
    void put(byte[] b) { if (n + b.length / 2 > m.length) n = 0; for (int i = 0; i + 1 < b.length; i += 2) m[n++] = MAG[(b[i] & 255) << 8 | b[i + 1] & 255]; int j = 1, e = n - FULL - 2; while (j < e) { int k = pre(j) ? get(j) : 0; j += k > 0 ? k : 1; } int s = Math.max(0, j - 1); System.arraycopy(m, s, m, 0, n - s); n -= s; total += b.length / 2; }
    boolean pre(int j) {
      float[] m = this.m; float a = m[j], c = m[j + 2], d = m[j + 7], f = m[j + 9]; if (!(a > m[j + 1] && m[j + 1] < c && c > m[j + 3] && m[j + 3] < a && m[j + 4] < a && m[j + 5] < a && m[j + 6] < a && d > m[j + 8] && m[j + 8] < f && f > m[j + 6])) return false;
      float h = (a + c + d + f) / 6; return m[j + 4] < h && m[j + 5] < h && m[j + 11] < h && m[j + 12] < h && m[j + 13] < h && m[j + 14] < h;
    }
    int get(int j) { for (int p = 0; p < 2; p++) { System.arraycopy(m, j - 1, w, 0, FULL + 1); if (p == 1) { if (!phase()) return 0; } int k = bits(); if (k > 0) return k; } return 0; }
    /** Відліки припали між півбітами: повертаємо частину енергії назад. */
    boolean phase() {
      float t = (w[1] + w[3] + w[8] + w[10]) * 2, lat = w[2] + w[4] + w[9] + w[11]; boolean late = lat > (w[7] + w[0] + w[2] + w[9]); float up, dn; if (late) { float r = Math.min(.33f, (w[4] + w[11]) / Math.max(1, t)); up = 1 + r; dn = 1 - r; } else { float r = Math.min(.33f, (w[0] + w[7]) / Math.max(1, t)); up = 1 + r; dn = 1 - r; }
      if (Math.abs(up - 1) < .01) return false;
      if (late) for (int i = 17; i < FULL - 1; i += 2) { if (w[i] > w[i + 1]) w[i + 2] *= dn; else w[i + 2] *= up; } else for (int i = FULL - 1; i > 18; i -= 2) { if (w[i - 1] > w[i]) w[i - 2] *= up; else w[i - 2] *= dn; }
      return true;
    }
    int bits() {
      byte[] g = new byte[14]; float del = 0; int prev = 0, len = 112; for (int i = 0; i < len; i++) { float a = w[17 + 2 * i], b = w[18 + 2 * i]; int v = i > 0 && Math.abs(a - b) < 1.2f ? prev : a > b ? 1 : 0; prev = v; g[i >> 3] |= v << (7 - (i & 7)); del += Math.abs(a - b); if (i == 4) { int df = (g[0] & 255) >> 3; len = df >= 16 ? 112 : 56; } if (i == 7 && del < 8 * 2.5f) return 0; }
      if (del / len < 2.5f) return 0; int df = (g[0] & 255) >> 3, by = len / 8, r = crc(g, by); long t = total; int id = (g[1] & 255) << 16 | (g[2] & 255) << 8 | g[3] & 255;
      if (df == 17 || df == 18) { if (r != 0) { int x = FIX.getOrDefault(r, -1); if (x < 5) return 0; g[x >> 3] ^= 1 << (7 - (x & 7)); id = (g[1] & 255) << 16 | (g[2] & 255) << 8 | g[3] & 255; if (!known.containsKey(id)) return 0; } } // виправляємо біт лише для вже відомого борту
      else if (df == 11) { if (r != 0 && !(r < 80 && known.containsKey(id))) return 0; }
      else if (df == 0 || df == 4 || df == 5 || df == 16 || df == 20 || df == 21) { Long k = known.get(r); if (k == null || t - k > 120000000L) return 0; id = r; } else return 0;
      known.put(id, t); if (known.size() > 3000) known.values().removeIf(v -> t - v > 600000000L); o.msg("ms", String.format("%06x", id) + hex(g, by)); return 16 + 2 * len;
    }
    static final int[] T = new int[256]; static { for (int i = 0; i < 256; i++) { int c = i << 16; for (int k = 0; k < 8; k++) c = (c & 0x800000) != 0 ? c << 1 ^ 0xFFF409 : c << 1; T[i] = c & 0xFFFFFF; } }
    static int crc(byte[] g, int by) { int c = 0; for (int i = 0; i < by - 3; i++) c = (c << 8 ^ T[(c >> 16 ^ g[i]) & 255]) & 0xFFFFFF; return c ^ (g[by - 3] & 255) << 16 ^ (g[by - 2] & 255) << 8 ^ g[by - 1] & 255; }
    static final Map<Integer, Integer> FIX = new HashMap<>(); static { for (int i = 0; i < 112; i++) { byte[] g = new byte[14]; g[i >> 3] = (byte) (1 << (7 - (i & 7))); FIX.put(crc(g, 14), i); } }
  }

  // ---------- кораблі: AIS, 161,975 і 162,025 МГц ----------
  static class Ais {
    final Ch a, b; Ais(Out o) { a = new Ch(o, 25000, "A"); b = new Ch(o, -25000, "B"); }
    void put(float r, float i) { a.put(r, i); b.put(r, i); }
    static class Ch {
      final SdrLink.Dec d = new SdrLink.Dec(SdrLink.fir(71, 8500 / 240000.0), 2); final double st; double ph; float lr, li; double dc; final double[] w = new double[8]; int p; double s; final Hdlc[] h = new Hdlc[3]; double lv;
      Ch(Out o, double off, String nm) { st = 2 * Math.PI * off / 240000; long[] last = new long[2]; for (int i = 0; i < h.length; i++) h[i] = new Hdlc(9600 / 120000.0, f -> { long k = Arrays.hashCode(f); if (last[0] == k && nn - last[1] < 60000) return; last[0] = k; last[1] = nn; o.msg("ais", nm + hex(f, f.length)); }); }
      long nn;
      void put(float r, float i) {
        ph += st; if (ph > Math.PI) ph -= 2 * Math.PI; else if (ph < -Math.PI) ph += 2 * Math.PI; float c = (float) Math.cos(ph), q = (float) Math.sin(ph); if (!d.put(r * c - i * q, i * c + r * q)) return; nn++;
        double z = Math.atan2(d.im * lr - d.re * li, d.re * lr + d.im * li); lr = d.re; li = d.im; s += z - w[p]; w[p] = z; if (++p == 8) p = 0; double v = s / 8; dc += (Math.max(-.15, Math.min(.15, v)) - dc) * .004; h[0].put(v > dc); h[1].put(v > 0); h[2].put(v > dc * .5);
      }
    }
  }
  /** Кадри HDLC: прапорці, вставлені нулі, контрольна сума. */
  static class Hdlc {
    interface F { void put(byte[] f); } final SdrLink.Clk c; final F o; boolean prev; int sh, ones, nb = -9999, cur, len; final byte[] f = new byte[400]; Hdlc(double st, F o) { c = new SdrLink.Clk(st); this.o = o; }
    void put(boolean v) {
      if (!c.put(v)) return; int bit = v == prev ? 1 : 0; prev = v; sh = sh >> 1 | bit << 7; if (sh == 0x7E) { end(); nb = cur = len = ones = 0; return; } if (nb < 0) return;
      if (bit == 1) { if (++ones > 6) { nb = -9999; return; } } else { boolean st = ones == 5; ones = 0; if (st) return; } cur = cur >> 1 | bit << 7; if (++nb == 8) { nb = 0; if (len < f.length) f[len++] = (byte) cur; cur = 0; }
    }
    void end() { if (len < 11) return; int k = 0xFFFF; for (int i = 0; i < len; i++) { k ^= f[i] & 255; for (int j = 0; j < 8; j++) k = (k & 1) != 0 ? k >> 1 ^ 0x8408 : k >> 1; } if (k == 0xF0B8) o.put(Arrays.copyOf(f, len - 2)); }
  }

  // ---------- датчики 433/868 МГц: вирізаємо сплески сигналу, розбирає їх rtl_433 у WebAssembly ----------
  static class Burst {
    final Out o; final int pre, tail, max, min; final float[] a, b; int w, n = -1, low, seen; double nf = -1; final float[] sm = new float[8]; int sp; double ss;
    Burst(Out o, double fs) { this.o = o; pre = (int) (.012 * fs); tail = (int) (.045 * fs); max = (int) (1.3 * fs); min = (int) (.0015 * fs); a = new float[max + pre]; b = new float[max + pre]; }
    void put(float r, float i) {
      float p = (float) Math.sqrt(r * r + i * i); ss += p - sm[sp]; sm[sp] = p; sp = sp + 1 & 7; double e = ss / 8;
      if (n < 0) { a[w] = r; b[w] = i; w = (w + 1) % pre; if (seen < 4 * pre) { seen++; nf = nf < 0 || seen < 5 ? e : nf + (e - nf) * .01; return; } if (e < nf * 2.1) { nf += (e - nf) * .0006; return; }
        float[] x = new float[pre], y = new float[pre]; for (int k = 0; k < pre; k++) { x[k] = a[(w + k) % pre]; y[k] = b[(w + k) % pre]; } System.arraycopy(x, 0, a, 0, pre); System.arraycopy(y, 0, b, 0, pre); n = pre; low = 0; return; }
      a[n] = r; b[n++] = i; low = e < nf * 1.8 ? low + 1 : Math.max(0, low - 25); if (low > tail) { if (n - pre - tail > min) out(); n = -1; w = 0; seen = 3 * pre; } else if (n == a.length) { n = -1; w = 0; seen = 0; nf = -1; } // безперервна несуча — не датчик
    }
    void out() { float m = 1e-6f; for (int k = 0; k < n; k++) m = Math.max(m, Math.max(Math.abs(a[k]), Math.abs(b[k]))); byte[] q = new byte[2 * n]; float g = 115 / m; for (int k = 0; k < n; k++) { q[2 * k] = (byte) Math.round(a[k] * g + 127.5f); q[2 * k + 1] = (byte) Math.round(b[k] * g + 127.5f); } o.msg("iq", b64(q)); }
  }
  static final char[] B6 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/".toCharArray();
  static String b64(byte[] b) { char[] c = new char[(b.length + 2) / 3 * 4]; for (int i = 0, k = 0; i < b.length; i += 3) { int v = (b[i] & 255) << 16 | (i + 1 < b.length ? (b[i + 1] & 255) << 8 : 0) | (i + 2 < b.length ? b[i + 2] & 255 : 0); c[k++] = B6[v >> 18]; c[k++] = B6[v >> 12 & 63]; c[k++] = i + 1 < b.length ? B6[v >> 6 & 63] : '='; c[k++] = i + 2 < b.length ? B6[v & 63] : '='; } return new String(c); }

  // ---------- RDS: назва станції й текст, 57 кГц ----------
  static class Rds {
    final Out o; final SdrLink.Dec d = new SdrLink.Dec(SdrLink.fir(161, 2600 / 240000.0), 20); int k; static final double[] C = new double[240], S = new double[240]; static { for (int i = 0; i < 240; i++) { C[i] = Math.cos(2 * Math.PI * 57 * i / 240); S[i] = -Math.sin(2 * Math.PI * 57 * i / 240); } }
    static final double T = 12000 / 1187.5; final float[] re = new float[32], im = new float[32]; long n; final Ph[] ph = new Ph[10]; long lastAt = -9999; String last = "";
    Rds(Out o) { this.o = o; for (int i = 0; i < 10; i++) ph[i] = new Ph(i * T / 10 + 16); }
    void put(double x) { boolean g = d.put((float) (x * C[k]), (float) (x * S[k])); if (++k == 240) k = 0; if (!g) return; re[(int) (n & 31)] = d.re; im[(int) (n & 31)] = d.im; n++; for (Ph p : ph) if (n > p.next + 1) { p.sym(); p.next += T; } }
    class Ph {
      double next; double pr, pi; int sh, cnt, pos = -1, good, lost; final int[] g = new int[4]; int have; Ph(double t) { next = t; }
      /** Двофазний символ: перша половина мінус друга; порівнюємо з попереднім, тому фаза несучої не потрібна. */
      void sym() { double a = 0, b = 0; for (int i = 0; i < 12; i++) { double t = i - 5.5, u = t / T; if (Math.abs(u) > .55) continue; double w = Math.sin(2 * Math.PI * u); double at = next - T / 2 + t; long q = (long) Math.floor(at); double f = at - q; int x = (int) (q & 31), y = (int) (q + 1 & 31); a += w * (re[x] * (1 - f) + re[y] * f); b += w * (im[x] * (1 - f) + im[y] * f); } int bit = a * pr + b * pi < 0 ? 1 : 0; pr = a; pi = b; bit(bit); }
      void bit(int v) {
        sh = (sh << 1 | v) & 0x3FFFFFF; cnt++; int s = syn(sh), w = s == 0xFC ? 0 : s == 0x198 ? 1 : s == 0x168 || s == 0x350 ? 2 : s == 0x1B4 ? 3 : -1;
        if (pos < 0) { if (w >= 0) { if (good > 0 && cnt % 26 == 0 && cnt <= 26 * 4 && (gb + cnt / 26) % 4 == w) { pos = w; lost = 0; take(w); cnt = 0; } else { good = 1; gb = w; cnt = 0; } } return; }
        if (cnt < 26) return; cnt = 0; pos = (pos + 1) % 4; if (w == pos) { lost = 0; take(pos); } else { have &= ~(1 << pos); if (++lost > 20) { pos = -1; good = 0; } } if (pos == 3) have = 0;
      }
      int gb; void take(int w) { g[w] = sh >> 10; have |= 1 << w; if (w == 3 && (have & 3) == 3) { String s = String.format("%04x%04x%s%04x", g[0], g[1], (have & 4) != 0 ? String.format("%04x", g[2]) : "----", g[3]); if (s.substring(4).equals(last) && n - lastAt < 600) return; last = s.substring(4); lastAt = n; o.msg("rds", s); } }
    }
    static int syn(int v) { int r = 0; for (int i = 25; i >= 0; i--) { r = r << 1 | v >> i & 1; if ((r & 0x400) != 0) r ^= 0x5B9; } return r & 0x3FF; }
  }

  // ---------- перевірка рації: зсув частоти, девіація, CTCSS, DCS ----------
  static class Tone {
    static final double[] CT = {67, 69.3, 71.9, 74.4, 77, 79.7, 82.5, 85.4, 88.5, 91.5, 94.8, 97.4, 100, 103.5, 107.2, 110.9, 114.8, 118.8, 123, 127.3, 131.8, 136.5, 141.3, 146.2, 151.4, 156.7, 159.8, 162.2, 165.5, 167.9, 171.3, 173.8, 177.3, 179.9, 183.5, 186.2, 189.9, 192.8, 196.6, 199.5, 203.5, 206.5, 210.7, 218.1, 225.7, 229.1, 233.6, 241.8, 250.3, 254.1};
    static final String DC = "023 025 026 031 032 036 043 047 051 053 054 065 071 072 073 074 114 115 116 122 125 131 132 134 143 145 152 155 156 162 165 172 174 205 212 223 225 226 243 244 245 246 251 252 255 261 263 265 266 271 274 306 311 315 325 331 332 343 346 351 356 364 365 371 411 412 413 423 431 432 445 446 452 454 455 462 464 465 466 503 506 516 523 526 532 546 565 606 612 624 627 631 632 654 662 664 703 712 723 731 732 734 743 754";
    /** 12 біт (100 і три вісімкові цифри) плюс 11 перевірних. */
    static int word(int c) { int d = 0x800 | c, r = 0; for (int i = 0; i < 12; i++) if ((d >> i & 1) != 0) r ^= P[i]; return r << 12 | d; }
    static final int[] P = new int[12]; static { build(); }
    /** Рядки перевірної матриці з породжувального многочлена x^11+x^9+x^7+x^6+x^5+x+1; молодший біт передають першим. */
    static void build() { for (int i = 0; i < 12; i++) { int v = 1 << (22 - i); for (int k = 22; k >= 11; k--) if ((v >> k & 1) != 0) v ^= GP << (k - 11); int r = 0; for (int k = 0; k < 11; k++) if ((v >> k & 1) != 0) r |= 1 << (10 - k); P[i] = r; } }
    static final int GP = 0xAE3;
    static final Map<Integer, String> WD = new HashMap<>(); static { for (String s : DC.split(" ")) WD.put(word(Integer.parseInt(s, 8)), s); }
    final Out o; int n, m, bn; double sum, box; final float[] d = new float[24000]; final double[] lo = new double[1000]; int lp; long tot; double hp; final SdrLink.Clk ck = new SdrLink.Clk(134.4 / 1000); int sh; long bits, last = -999; String dcs = "", cand = ""; int dn;
    Tone(Out o) { this.o = o; }
    void put(double z) {
      d[n++] = (float) z; sum += z; box += z; if (++m == 48) { m = 0; double v = box / 48; box = 0; lo[lp] = v; lp = (lp + 1) % 1000; hp += (v - hp) * (tot < 100 ? .1 : .003); if (ck.put(v > hp)) { sh = sh >> 1 | (v > hp ? 1 << 22 : 0); bits++; String c = WD.get(sh); if (c != null) { if (c.equals(cand) && (bits - last) % 23 == 0 && bits - last < 23 * 4) { if (++dn > 1) dcs = c; } else { cand = c; dn = 0; } last = bits; } } if (bits - last > 70) { dcs = ""; } tot++; } if (n < 24000) return;
      double mean = sum / n, off = mean * 48000 / 2 / Math.PI; float[] a = new float[n - 2]; for (int i = 0; i < a.length; i++) a[i] = Math.abs((d[i] + d[i + 1] + d[i + 2]) / 3 - (float) mean); Arrays.sort(a); double dev = a[(int) (a.length * .998)] * 48000 / 2 / Math.PI;
      double ct = 0, cd = 0; if (tot >= 1000) { double av = 0, e = 0; for (double v : lo) av += v / 1000; double[] w = new double[1000]; for (int i = 0; i < 1000; i++) w[i] = (lo[(lp + i) % 1000] - av) * (.5 - .5 * Math.cos(2 * Math.PI * i / 1000)); double best = 0; for (double f = 60; f <= 260; f += 1) e += amp(w, f) * amp(w, f); for (double f : CT) { double x = amp(w, f); if (x > best) { best = x; ct = f; } } double near = 0; for (double f = ct - 2; f <= ct + 2; f++) near += amp(w, f) * amp(w, f); cd = best * 48000 / 2 / Math.PI; if (near < e * .35 || cd < 120) { ct = 0; cd = 0; } }
      o.msg("tone", Math.round(off) + "," + Math.round(dev) + "," + ct + "," + Math.round(cd) + "," + (ct > 0 ? "" : dcs)); n = 0; sum = 0;
    }
    /** Амплітуда складової f після вікна Ганна, 1000 відліків/с; спад усереднення враховано. */
    static double amp(double[] w, double f) { double c = 0, s = 0, k = 2 * Math.PI * f / 1000; for (int i = 0; i < w.length; i++) { c += w[i] * Math.cos(k * i); s += w[i] * Math.sin(k * i); } double x = Math.PI * f / 1000; return Math.hypot(c, s) / (w.length * .25) * x / Math.sin(x); }
  }
}
