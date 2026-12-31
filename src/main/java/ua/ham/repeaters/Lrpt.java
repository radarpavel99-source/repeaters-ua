// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import java.util.Arrays;
import java.util.TreeMap;

/**
 * Знімки Meteor-M (LRPT, 137 МГц): OQPSK 72 або 80 тисяч символів/с → Вітербі → Рід — Соломон → пакети MSU-MR → рядки знімка.
 * Будову сигналу звірено з meteor_decode і meteor_demod (dbdexter-dev, MIT).
 */
class Lrpt {
  interface Out {
    /** Смуга 1568×8 точок: apid 64–69, y — номер смуги від початку, t — бортовий час, мс. */
    void line(int apid, int y, byte[] px, long t);
    /** Раз на пів секунди. st: 0 — шукаю, 1 — є сигнал, 2 — читаю кадри. */
    void stat(int st, double hz, int rs, double ber, double q, int good, int bad);
  }
  static final int FS = 240000, W = 1568;
  final Out out; final boolean qpsk, diff; java.io.OutputStream raw; int rawN;
  Lrpt(Out o) { this(o, false, true); }
  /** qpsk без diff — старий Meteor-M №2. */
  Lrpt(Out o, boolean qpsk, boolean diff) { out = o; this.qpsk = qpsk; this.diff = diff; setRate(72000); }

  /** Розбір у власному потоці, щоб не затримувати приймання. */
  static class Run extends Thread {
    final Lrpt l; final java.util.concurrent.ArrayBlockingQueue<float[]> q = new java.util.concurrent.ArrayBlockingQueue<>(300); float[] b = new float[8192]; int n; volatile boolean end; volatile int lost;
    Run(Lrpt l) { super("lrpt"); this.l = l; setDaemon(true); start(); }
    void put(float x, float y) { b[n++] = x; b[n++] = y; if (n < b.length) return; if (!q.offer(b)) lost++; b = new float[8192]; n = 0; }
    void close() { end = true; }
    @Override public void run() { try { while (true) { float[] a = q.poll(200, java.util.concurrent.TimeUnit.MILLISECONDS); if (a == null) { if (end) break; continue; } for (int i = 0; i < a.length; i += 2) l.put(a[i], a[i + 1]); } l.flush(); } catch (InterruptedException ignored) {} finally { if (l.raw != null) try { l.raw.close(); } catch (java.io.IOException ignored) {} } }
  }

  // ---------- демодулятор ----------
  static final int PH = 64, HL = 16, NT = 2 * HL + 1, NF = 16384; int rs; double sps; float[][] flt;
  final float[] hr = new float[4096], hi = new float[4096]; long n; double t = 40, w, phase, freq, wi; float agc = 1; int half; double pi, pq, mi, mq, li, lq, evm = 1; int since, stN; boolean have;
  void setRate(int r) {
    if (r == rs) return; rs = r; sps = (double) FS / r; w = sps / 2; wi = 0; flt = new float[PH + 1][NT]; double a = .55;
    for (int p = 0; p <= PH; p++) for (int k = 0; k < NT; k++) flt[p][k] = (float) (rrc((k - HL - (double) p / PH) / sps, a) / sps);
    it = null; vit.lock = false;
  }
  static double rrc(double x, double a) { if (Math.abs(x) < 1e-7) return 1 - a + 4 * a / Math.PI; double q = 4 * a * x; if (Math.abs(1 - q * q) < 1e-6) return a / Math.sqrt(2) * ((1 + 2 / Math.PI) * Math.sin(Math.PI / 4 / a) + (1 - 2 / Math.PI) * Math.cos(Math.PI / 4 / a)); return (Math.sin(Math.PI * x * (1 - a)) + q * Math.cos(Math.PI * x * (1 + a))) / (Math.PI * x * (1 - q * q)); }

  void put(float x, float y) {
    int k = (int) (n & 2047); hr[k] = hr[k + 2048] = x; hi[k] = hi[k + 2048] = y; n++; coarse(x, y);
    while (t + HL + 1 < n) strobe();
    if (++stN >= FS / 2) { stN = 0; out.stat(vit.lock ? frames.lock > 0 ? 2 : 1 : 0, freq / (2 * Math.PI) * 2 * rs, rs, vit.ber, evm, good, bad); }
  }
  void strobe() {
    long i0 = (long) Math.floor(t); int p = (int) Math.round((t - i0) * PH); float[] f = flt[p]; int b = (int) (i0 - HL & 2047); float r = 0, i = 0; for (int k = 0; k < NT; k++) { r += f[k] * hr[b + k]; i += f[k] * hi[b + k]; }
    double c = Math.cos(phase), s = Math.sin(phase), u = (r * c + i * s) * agc, v = (i * c - r * s) * agc; agc *= 1 - .0005 * (Math.sqrt(u * u + v * v) - 1.2); agc = Math.max(1e-4f, Math.min(1e5f, agc));
    phase += freq; if (phase > Math.PI) phase -= 2 * Math.PI; else if (phase < -Math.PI) phase += 2 * Math.PI; t += w + wi; half ^= 1;
    double te = 0, pe = 0; boolean upd = false;
    if (half == 1) { // I: рішення; Q: середина переходу
      if (qpsk) { te = mi * (li - sg(u)) + mq * (lq - sg(v)); li = sg(u); lq = sg(v); pe = sg(u) * v - sg(v) * u; soft(u); soft(v); ev(u); ev(v); upd = true; }
      else { te = mi * (li - sg(u)); li = sg(u); pi = u; soft(u); ev(u); mq = v; }
    } else if (qpsk) { mi = u; mq = v; }
    else { te = mq * (lq - sg(v)); lq = sg(v); pe = sg(pi) * v - sg(v) * pi; soft(v); ev(v); mi = u; upd = true; }
    if (te != 0) { te = Math.max(-1, Math.min(1, te)); t += te * .012 * sps; wi += te * 2e-6 * sps; wi = Math.max(-2e-4 * sps, Math.min(2e-4 * sps, wi)); }
    if (upd) { pe = Math.max(-1, Math.min(1, pe)); phase += pe * .018; freq += pe * .00007; double m = 2 * Math.PI * 9000 / (2 * rs); freq = Math.max(-m, Math.min(m, freq)); }
  }
  static double sg(double x) { return x < 0 ? -1 : 1; }
  void ev(double x) { double e = Math.abs(x) - .85; evm += (e * e - evm) * .0005; }

  // ---------- груба частота: у квадраті сигналу OQPSK є дві лінії на 2f ± швидкість ----------
  final float[] fr = new float[NF], fi = new float[NF]; final double[] ac = new double[NF]; int fp, fn; static final float[] CO = new float[NF], SI = new float[NF]; static { for (int i = 0; i < NF; i++) { CO[i] = (float) Math.cos(2 * Math.PI * i / NF); SI[i] = (float) Math.sin(2 * Math.PI * i / NF); } }
  void coarse(float x, float y) {
    if (vit.lock) { fp = fn = 0; return; } float a = x * x - y * y, b = 2 * x * y; if (qpsk) { float c = a * a - b * b; b = 2 * a * b; a = c; } fr[fp] = a; fi[fp] = b; if (++fp < NF) return; fp = 0; if (fn == 0) Arrays.fill(ac, 0); fft(fr, fi); for (int i = 0; i < NF; i++) ac[i] += fr[i] * fr[i] + fi[i] * fi[i]; if (++fn < 6) return; fn = 0;
    double bin = (double) FS / NF, best = 0, bf = 0; int br = rs, m = qpsk ? 4 : 2, lim = (int) (m * 7000 / bin); double[] so = ac.clone(); Arrays.sort(so); double med = so[NF / 2];
    for (int r : qpsk ? new int[]{72000} : new int[]{72000, 80000}) { double o = qpsk ? 0 : r / bin; for (int k = -lim; k <= lim; k++) { double v = qpsk ? at(k) : Math.sqrt(at(k + o) * at(k - o)); if (v > best) { best = v; bf = k; br = r; } } }
    if (best < med * (qpsk ? 12 : 7)) return; have = true; setRate(br); double f = bf * bin / m; double cur = freq / (2 * Math.PI) * 2 * rs; if (Math.abs(f - cur) > 25) freq = 2 * Math.PI * f / (2 * rs);
  }
  double at(double k) { int i = (int) Math.round(k); return Math.max(ac[i & NF - 1], Math.max(ac[(int) Math.floor(k) & NF - 1], ac[(int) Math.ceil(k) & NF - 1])); }
  static void fft(float[] a, float[] b) {
    for (int i = 1, j = 0; i < NF; i++) { int k = NF >> 1; for (; (j & k) != 0; k >>= 1) j ^= k; j ^= k; if (i < j) { float q = a[i]; a[i] = a[j]; a[j] = q; q = b[i]; b[i] = b[j]; b[j] = q; } }
    for (int l = 2; l <= NF; l <<= 1) { int h = l >> 1, s = NF / l; for (int k = 0; k < h; k++) { float c = CO[k * s], d = -SI[k * s]; for (int i = k; i < NF; i += l) { int q = i + h; float x = a[q] * c - b[q] * d, y = a[q] * d + b[q] * c; a[q] = a[i] - x; b[q] = b[i] - y; a[i] += x; b[i] += y; } } }
  }

  // ---------- м'які біти; у режимі 80k — позначки 0x27 і розплутування ----------
  Inter it;
  void soft(double x) { int v = (int) Math.max(-127, Math.min(127, Math.round(x * 90))); if (rs == 80000) { if (it == null) it = new Inter(); it.put(v); } else vit.put(v); }
  class Inter {
    static final int F = 64, D = 2048, B = 36; final byte[] b = new byte[80 * F], ring = new byte[B * B * D]; int n, skip, wr, br, miss; boolean lock, alt; long pos;
    void put(int v) { if (skip > 0) { skip--; pos++; return; } b[n++] = (byte) (alt && (pos & 1) == 1 ? -v : v); pos++; if (n < b.length) return; n = 0;
      double[] r = new double[80]; int bp = 0; boolean ba = false; double bv = 0, sum = 0; for (int a = 0; a < 2; a++) for (int p = 0; p < 80; p++) { double s = 0; for (int f = 0; f < F - 1; f++) for (int j = 0; j < 8; j++) { int q = 80 * f + p + j, z = b[q]; if ((0x27 >> 7 - j & 1) == 1) z = -z; if (a == 1 && (q & 1) == 1) z = -z; s += z; } s = Math.abs(s); sum += s; if (s > bv) { bv = s; bp = p; ba = a == 1; } }
      boolean ok = bv > 5 * sum / 160; if (!lock || bp != 0 || ba) { if (!ok) { if (++miss > 8) lock = false; if (!lock) return; } else { if (lock && ++miss < 3) { emit(); return; } if (ba) alt = !alt; skip = bp; lock = true; miss = 0; br = 0; return; } } else miss = 0; emit(); }
    void emit() { for (int f = 0; f < F; f++) for (int j = 8; j < 80; j++) { int w = Math.floorMod(wr - br * D * B, ring.length); ring[w] = b[80 * f + j]; wr = (wr + 1) % ring.length; br = (br + 1) % B; int rd = (wr - 1 + B * D) % ring.length; vit.put(ring[rd]); ring[rd] = 0; } }
  }

  // ---------- згортковий код K=7, 1/2 ----------
  static final int G1 = 0x79, G2 = 0x5B; static final byte[] OUT = new byte[128]; static { for (int i = 0; i < 128; i++) OUT[i] = (byte) ((Integer.bitCount(i & G1) & 1) << 1 | Integer.bitCount(i & G2) & 1); }
  final Vit vit = new Vit(); final Frames frames = new Frames();
  class Vit {
    static final int N = 1024, T = 128; final int[] s = new int[2 * N + 2]; int n, hyp, idleB; boolean lock; double ber = .5; int badN, idle; int[] m = new int[64], m2 = new int[64]; final long[] dec = new long[N + T]; final int[] sa = new int[N + T], sb = new int[N + T]; int fill;
    void put(int v) { s[n++] = v; if (n < s.length) return; run(); }
    /** Варіанти: 0/1 — знак другого потоку, 0/2 — зсув на пів символа (OQPSK) або обмін потоків (QPSK). */
    int a(int h, int i) { return (h & 2) == 0 ? s[2 * i] : qpsk ? s[2 * i + 1] : s[2 * i + 1]; }
    int b(int h, int i) { int v = (h & 2) == 0 ? s[2 * i + 1] : qpsk ? s[2 * i] : s[2 * i + 2]; return (h & 1) == 0 ? v : -v; }
    void run() {
      if (!lock) { if (!have && (++idleB & 3) != 0) { next(); return; } double best = 1; int bh = 0; for (int h = 0; h < 4; h++) { double e = trial(h); if (e < best) { best = e; bh = h; } } if (best > .108) { ber = best; next(); return; } hyp = bh; lock = true; badN = 0; idle = 0; ber = best; Arrays.fill(m, 0); fill = 0; frames.reset(); }
      for (int i = 0; i < N; i++) { int x = a(hyp, i), y = b(hyp, i); sa[fill + i] = x; sb[fill + i] = y; dec[fill + i] = step(x, y); } int e = fill + N; norm();
      int st = 0; for (int i = 1; i < 64; i++) if (m[i] > m[st]) st = i; byte[] bits = new byte[e]; for (int i = e - 1; i >= 0; i--) { bits[i] = (byte) (st >> 5); st = (int) (st << 1 & 63 | dec[i] >>> st & 1); }
      int o = e - T, er = 0; int sh = st; for (int i = 0; i < o; i++) { int c = bits[i] << 6 | sh; sh = c >> 1; int q = OUT[c]; if (sa[i] < 0 != q >> 1 > 0) er++; if (sb[i] < 0 != (q & 1) > 0) er++; frames.bit(bits[i]); }
      System.arraycopy(dec, o, dec, 0, T); System.arraycopy(sa, o, sa, 0, T); System.arraycopy(sb, o, sb, 0, T); fill = T; ber += ((double) er / 2 / o - ber) * .2; badN = (double) er / 2 / o > .118 ? badN + 1 : 0; idle += o; if (badN > 24 || idle > 8192 * 24) { lock = false; ber = .5; frames.lock = 0; } next();
    }
    void next() { s[0] = s[2 * N]; s[1] = s[2 * N + 1]; n = 2; }
    /** Стан — 6 останніх бітів, новий у старшому розряді. Кожен стан має двох попередників, що різняться молодшим бітом. */
    long step(int x, int y) {
      long d = 0; for (int ns = 0; ns < 64; ns++) { int p0 = ns << 1 & 63, c0 = ns << 1 & 127, o0 = OUT[c0], b0 = (o0 >> 1 == 0 ? x : -x) + ((o0 & 1) == 0 ? y : -y); int u = m[p0] + b0, v = m[p0 | 1] - b0; if (v > u) { m2[ns] = v; d |= 1L << ns; } else m2[ns] = u; } int[] z = m; m = m2; m2 = z; return d;
    }
    void norm() { int x = m[0]; for (int i = 0; i < 64; i++) m[i] -= x; }
    double trial(int h) { Arrays.fill(m, 0); int K = 1000; long[] d = new long[K]; for (int i = 0; i < K; i++) d[i] = step(a(h, i), b(h, i)); int st = 0; for (int i = 1; i < 64; i++) if (m[i] > m[st]) st = i; int er = 0; for (int i = K - 1; i >= 0; i--) { int p = (int) (st << 1 & 63 | d[i] >>> st & 1), q = OUT[(st >> 5) << 6 | p]; if (a(h, i) < 0 != q >> 1 > 0) er++; if (b(h, i) < 0 != (q & 1) > 0) er++; st = p; } return er / 2.0 / K; }
  }

  // ---------- кадри: 0x1ACFFC1D + 1020 байтів ----------
  int good, bad; static final int ASM = 0x1ACFFC1D; static final byte[] PN = new byte[255]; static { int s = 255; for (int i = 0; i < 255; i++) { int v = 0; for (int j = 0; j < 8; j++) { v = v << 1 | s & 1; int b = (s >> 7 ^ s >> 5 ^ s >> 3 ^ s) & 1; s = s >> 1 | b << 7; } PN[i] = (byte) v; } }
  class Frames {
    int sh, last, cnt = -1, lock; boolean inv; final byte[] f = new byte[1020];
    void reset() { cnt = -1; sh = 0; lock = 0; }
    void bit(int b) {
      if (diff) { int x = b ^ last; last = b; b = x; } sh = sh << 1 | b;
      if (cnt < 0) { int e = Integer.bitCount(sh ^ ASM); if (e <= 2 || !diff && e >= 30) { inv = e >= 30; cnt = 0; } return; }
      if (cnt < 8160) { int k = cnt >> 3; f[k] = (byte) (f[k] << 1 | (inv ? b ^ 1 : b)); if (++cnt == 8160) frame(); return; }
      if (++cnt == 8192) { int e = Integer.bitCount(sh ^ (inv ? ~ASM : ASM)); cnt = e <= 9 || lock > 0 && e < 13 ? 0 : -1; if (cnt < 0) lock = 0; }
    }
    void frame() { for (int i = 0; i < 1020; i++) f[i] ^= PN[i % 255]; int e = Rs.fix(f); if (e < 0) { bad++; if (lock > 0) lock--; } else { good++; lock = 4; vit.idle = 0; vcdu(f); } }
  }

  /** Рід — Соломон (255,223), 4 переплетені слова. */
  static class Rs {
    static final int[] A = new int[510], L = new int[256]; static { int x = 1; for (int i = 0; i < 255; i++) { A[i] = A[i + 255] = x; L[x] = i; x <<= 1; if (x > 255) x ^= 0x187; } }
    static int mul(int a, int b) { return a == 0 || b == 0 ? 0 : A[L[a] + L[b]]; } static int inv(int a) { return A[255 - L[a]]; } static int pw(int e) { return A[Math.floorMod(e, 255)]; }
    static int fix(byte[] d) { int t = 0; for (int k = 0; k < 4; k++) { int e = word(d, k); if (e < 0) return -1; t += e; } return t; }
    static int word(byte[] d, int o) {
      int[] s = new int[32]; int any = 0; for (int i = 0; i < 32; i++) { int r = pw((112 + i) * 11), v = 0; for (int j = 0; j < 255; j++) v = mul(v, r) ^ d[4 * j + o] & 255; s[i] = v; any |= v; } if (any == 0) return 0;
      int[] c = new int[33], b = new int[33]; c[0] = b[0] = 1; int l = 0, m = 1, bb = 1; for (int n = 0; n < 32; n++) { int q = s[n]; for (int i = 1; i <= l; i++) q ^= mul(c[i], s[n - i]); if (q == 0) { m++; continue; } int[] p = c.clone(); int g = mul(q, inv(bb)); for (int i = m; i < 33; i++) c[i] ^= mul(g, b[i - m]); if (2 * l <= n) { l = n + 1 - l; b = p; bb = q; m = 1; } else m++; }
      if (l > 16) return -1; int[] om = new int[32]; for (int i = 0; i < 32; i++) for (int j = 0; j <= l && j <= i; j++) om[i] ^= mul(c[j], s[i - j]); int found = 0; int[] at = new int[16], ev = new int[16];
      for (int j = 0; j < 255 && found < l; j++) { int e = 254 - j, x = -11 * e, v = 0; for (int i = 0; i <= l; i++) v ^= mul(c[i], pw(x * i)); if (v != 0) continue; int num = 0, den = 0; for (int i = 0; i < 32; i++) num ^= mul(om[i], pw(x * i)); for (int i = 1; i <= l; i += 2) den ^= mul(c[i], pw(x * (i - 1))); if (den == 0) return -1; ev[found] = mul(mul(num, inv(den)), pw(11 * e * (1 - 112))); at[found++] = 4 * j + o; }
      if (found != l) return -1; for (int i = 0; i < l; i++) d[at[i]] ^= ev[i]; return l;
    }
  }

  // ---------- пакети ----------
  int vc = -1; byte[] pb = new byte[8192]; int pn; boolean sync;
  void vcdu(byte[] f) {
    if ((f[1] & 63) != 5 || f[0] >> 6 == 0) return; int c = (f[2] & 255) << 16 | (f[3] & 255) << 8 | f[4] & 255, hp = (f[8] & 7) << 8 | f[9] & 255; if (c != (vc + 1 & 0xffffff)) { sync = false; pn = 0; } vc = c; int o = 10; if (!sync) { if (hp >= 882) return; o += hp; sync = true; pn = 0; }
    int k = 892 - o; if (pn + k > pb.length) { sync = false; pn = 0; return; } System.arraycopy(f, o, pb, pn, k); pn += k; int p = 0; while (pn - p >= 6) { int l = ((pb[p + 4] & 255) << 8 | pb[p + 5] & 255) + 7; if (l > 4096) { sync = false; pn = 0; return; } if (pn - p < l) break; packet(pb, p, l); p += l; } System.arraycopy(pb, p, pb, 0, pn - p); pn -= p;
  }
  static final int MAX = 6 << 20; long t0 = -1;
  void packet(byte[] b, int o, int l) { int id = (b[o] & 7) << 8 | b[o + 1] & 255; if (id < 64 || id > 69 || l < 21) return; if (raw != null && rawN < MAX) try { raw.write(b, o, l); rawN += l; } catch (java.io.IOException e) { raw = null; } show(b, o, l, id); }
  /** Збережений прохід: пакети поспіль. */
  void replay(byte[] b) { raw = null; int p = 0; while (b.length - p >= 6) { int l = ((b[p + 4] & 255) << 8 | b[p + 5] & 255) + 7; if (b.length - p < l) break; packet(b, p, l); p += l; } flush(); }
  final TreeMap<Integer, byte[]> cur = new TreeMap<>(); int curY = -1; long curT;
  void show(byte[] b, int o, int l, int id) {
    long tm = ((b[o + 6] & 255) << 8 | b[o + 7] & 255) * 86400000L + ((b[o + 8] & 255L) << 24 | (b[o + 9] & 255) << 16 | (b[o + 10] & 255) << 8 | b[o + 11] & 255); int mc = b[o + 14] & 255, q = b[o + 19] & 255; if (mc > 182 || mc % 14 != 0) return; if (t0 < 0) t0 = tm;
    long y = Math.round((tm - t0) / 1231.145); if (y < 0 || y > 1200) return; if (y != curY) { flush(); curY = (int) y; curT = tm; } byte[] px = cur.get(id); if (px == null) cur.put(id, px = new byte[W * 8]); jpeg(b, o + 20, o + l, q, px, mc * 8);
  }
  void flush() { for (java.util.Map.Entry<Integer, byte[]> e : cur.entrySet()) out.line(e.getKey(), curY, e.getValue(), curT); cur.clear(); }

  // ---------- JPEG: 14 блоків 8×8 ----------
  static final int[] QT = {16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99};
  static final int[] ZZ = {0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63};
  static final int[] DCL = {2, 3, 3, 3, 3, 3, 4, 5, 6, 7, 8, 9}, ACN = {0, 0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 125};
  static final int[] ACT = {1, 2, 3, 0, 4, 17, 5, 18, 33, 49, 65, 6, 19, 81, 97, 7, 34, 113, 20, 50, 129, 145, 161, 8, 35, 66, 177, 193, 21, 82, 209, 240, 36, 51, 98, 114, 130, 9, 10, 22, 23, 24, 25, 26, 37, 38, 39, 40, 41, 42, 52, 53, 54, 55, 56, 57, 58, 67, 68, 69, 70, 71, 72, 73, 74, 83, 84, 85, 86, 87, 88, 89, 90, 99, 100, 101, 102, 103, 104, 105, 106, 115, 116, 117, 118, 119, 120, 121, 122, 131, 132, 133, 134, 135, 136, 137, 138, 146, 147, 148, 149, 150, 151, 152, 153, 154, 162, 163, 164, 165, 166, 167, 168, 169, 170, 178, 179, 180, 181, 182, 183, 184, 185, 186, 194, 195, 196, 197, 198, 199, 200, 201, 202, 210, 211, 212, 213, 214, 215, 216, 217, 218, 225, 226, 227, 228, 229, 230, 231, 232, 233, 234, 241, 242, 243, 244, 245, 246, 247, 248, 249, 250};
  static final float[][] CT = new float[8][8]; static { for (int x = 0; x < 8; x++) for (int u = 0; u < 8; u++) CT[x][u] = (float) (Math.cos((2 * x + 1) * u * Math.PI / 16) * (u == 0 ? Math.sqrt(.125) : .5)); }
  static class Bits { final byte[] b; int p; final int e; Bits(byte[] b, int o, int end) { this.b = b; p = o * 8; e = end * 8; } int get(int n) { int v = 0; for (int i = 0; i < n; i++, p++) v = v << 1 | (p < e ? b[p >> 3] >> 7 - (p & 7) & 1 : 0); return v; } boolean end() { return p > e; } }
  static int ext(Bits s, int c) { if (c == 0) return 0; int v = s.get(c); return v < 1 << c - 1 ? v - (1 << c) + 1 : v; }
  static void jpeg(byte[] b, int o, int end, int q, byte[] px, int x0) {
    if (q == 0 || q > 100) return; int cr = q < 50 ? 5000 / q : 200 - 2 * q; Bits s = new Bits(b, o, end); int dc = 0; float[] f = new float[64], w = new float[64];
    for (int k = 0; k < 14; k++) {
      int v = s.get(2), c = 0; if (v != 0) { v = v << 1 | s.get(1); if (v < 7) c = v - 1; else { c = 6; while (s.get(1) == 1) if (++c > 11) return; } } dc += ext(s, c); Arrays.fill(f, 0); f[0] = dc * qt(0, cr);
      for (int r = 1; r < 64; r++) { int code = s.get(1), first = 0, ix = 0, sy = -1; for (int j = 2; j <= 16; j++) { code = code << 1 | s.get(1); if (code - first < ACN[j]) { sy = ACT[ix + code - first]; break; } first = first + ACN[j] << 1; ix += ACN[j]; } if (sy < 0) return; if (sy == 0) break; r += sy >> 4; int a = ext(s, sy & 15); if (r > 63) return; if (a != 0) { int z = ZZ[r]; f[z] = a * qt(z, cr); } }
      if (s.end()) return;
      for (int y = 0; y < 8; y++) for (int x = 0; x < 8; x++) { float a = 0; for (int u = 0; u < 8; u++) a += f[y * 8 + u] * CT[x][u]; w[y * 8 + x] = a; }
      for (int y = 0; y < 8; y++) for (int x = 0; x < 8; x++) { float a = 128; for (int u = 0; u < 8; u++) a += w[u * 8 + x] * CT[y][u]; px[y * W + x0 + k * 8 + x] = (byte) Math.max(1, Math.min(255, Math.round(a))); }
    }
  }
  static int qt(int z, int cr) { return Math.max(1, (QT[z] * cr / 50 + 1) / 2); }
}
