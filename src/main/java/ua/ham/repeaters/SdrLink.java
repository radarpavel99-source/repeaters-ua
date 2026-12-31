// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import java.io.DataOutputStream;
import java.io.InputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.util.*;

/** RTL-SDR: у телефоні через USB (RtlUsb) або в комп'ютері через протокол rtl_tcp. Рівень, звук, APRS, метеозонди RS41, сканер. */
public class SdrLink {
  public interface Cb { default java.io.OutputStream satOut() { return null; } void state(int s, String m); void ax25(byte[] f); void rs41(byte[] f); void level(double f, double snr, double db, int clip); void spec(double lo, double hi, float[] db); void peaks(double[] f, double[] snr); void hit(double f, double snr, String mode, boolean on); void pcm(short[] a, int n); default void msg(String kind, String val) {} default void wf(double c, byte[] row) {} }
  static final int FS = 960000, N = 2048; static final double BIN = (double) FS / N;
  /** Після перебудови в черзі rtl_tcp ще лежать старі дані: один блок 256 КБ і запас. */
  int stale = 262144 + 115200;
  final Cb cb; volatile int gen; volatile boolean on; Socket sock; DataOutputStream out;
  SdrLink(Cb c) { cb = c; for (int i = 0; i < N; i++) win[i] = (float) (.5 - .5 * Math.cos(2 * Math.PI * i / N)); }

  // ---------- з'єднання ----------
  public void open(String host, int port) {
    stop(); final int my = ++gen; cb.state(3, "З'єднуюсь із приймачем " + host + "…");
    new Thread(() -> {
      boolean was = false; try (Socket s = new Socket()) {
        s.setReceiveBufferSize(1 << 18); s.connect(new InetSocketAddress(host, port), 6000); s.setSoTimeout(6000); s.setTcpNoDelay(true);
        InputStream in = s.getInputStream(); byte[] h = new byte[12]; full(in, h, 12); if (h[0] != 'R' || h[1] != 'T' || h[2] != 'L') throw new Exception("за цією адресою не rtl_tcp");
        synchronized (this) { if (gen != my) return; sock = s; out = new DataOutputStream(s.getOutputStream()); on = was = true; }
        ds = -1; rate = FS; cmd(2, FS); cmd(5, ppm); applyGain(); reset(); if (fq > 0) retune(); cb.state(1, h[4] == 'U' ? "RTL-SDR" + (h[5] == 3 || h[5] == 4 ? " Blog V" + h[5] : "") + " через Wi-Fi" : tuner(h[7]));
        byte[] b = new byte[32768]; while (gen == my) { full(in, b, b.length); feed(b); }
      } catch (Exception e) { if (gen == my) { on = false; gen++; cb.state(4, was ? "Зв'язок із приймачем утрачено." : "Приймач не відповідає: " + (e instanceof java.net.SocketTimeoutException || e instanceof java.net.ConnectException ? "перевірте адресу, порт і чи запущено rtl_tcp" : e.getMessage())); } }
    }, "sdr").start();
  }
  /** Приймач, під'єднаний до телефона. read заповнює блок цілком або повертає від'ємне число. */
  public interface Usb extends RtlUsb.Io { String man(); String prod(); void start(); int read(byte[] b); void close(); }
  /** Коли приймачем користується інший пристрій через мережу, дані йдуть йому. */
  volatile Lan.Tap tap;
  /** Повернути приймач собі: ті самі налаштування, що були до віддавання. */
  synchronized void back() { if (dev == null) return; ds = -1; rate = FS; cmd(2, FS); cmd(5, ppm); applyGain(); reset(); if (sweep != null) step(); else if (fq > 0) retune(); }
  RtlUsb dev; Thread usbT; final ArrayDeque<byte[]> q = new ArrayDeque<>(); int lost; volatile int same, fails; // same — блоків поспіль без жодної зміни, fails — команд поспіль без відповіді
  public void openUsb(Usb u) {
    stop(); final int my = ++gen; final Thread prev = usbT; cb.state(3, "Готую приймач…");
    usbT = new Thread(() -> {
      RtlUsb d = null; Thread rd = null; boolean was = false; String err = "Приймач від'єднався. Перевірте перехідник і живлення.";
      try {
        if (prev != null) prev.join(4000); if (gen != my) return; d = new RtlUsb(u, u.man(), u.prod()); d.open(); d.sampleRate(FS); d.center(100000000); d.resetBuffer(); u.start();
        synchronized (this) { if (gen != my) return; dev = d; rate = FS; on = was = true; same = fails = 0; stale = 65536; q.clear(); ds = 0; cmd(5, ppm); applyGain(); reset(); if (fq > 0) retune(); }
        rd = new Thread(() -> { while (gen == my) { byte[] b = new byte[32768]; boolean bad = u.read(b) < 0; if (!bad) { int i = 1; while (i < b.length && b[i] == b[0]) i++; same = i == b.length ? same + 1 : 0; bad = same > 200 || fails > 5; } if (bad) { synchronized (q) { lost = my; q.notifyAll(); } return; } synchronized (q) { if (q.size() > 15) q.clear(); q.add(b); q.notifyAll(); } } }, "sdr-usb"); rd.setPriority(Thread.MAX_PRIORITY); rd.start();
        cb.state(1, d.model());
        while (gen == my) { byte[] b; synchronized (q) { while ((b = q.poll()) == null && gen == my && lost != my) q.wait(300); } Lan.Tap tp = tap; if (b != null) { if (tp != null) tp.put(b); else feed(b); } else if (lost == my) break; }
        if (gen == my) { on = false; gen++; cb.state(4, err); }
      } catch (Exception e) { if (gen == my) { on = false; gen++; cb.state(4, was ? err : "Приймач не запустився: " + e.getMessage() + "."); } }
      finally { synchronized (this) { if (dev == d) { dev = null; stale = 262144 + 115200; } if (d != null) d.close(); } if (rd != null) try { rd.join(2500); } catch (InterruptedException ignored) {} u.close(); }
    }, "sdr"); usbT.start();
  }
  /** Команди rtl_tcp для приймача в телефоні. */
  void local(int c, int v) {
    int was = dev.ds; switch (c) { case 2: dev.sampleRate(v); break; case 1: dev.center(v & 0xffffffffL); break; case 3: if (v == 0) dev.gain(true, 0); break; case 4: dev.gain(false, v); break; case 5: dev.ppm(v); break; case 8: dev.agc(v != 0); break; case 9: dev.directSampling(v); break; }
    if (dev.ds == 0 && was != 0) dev.gain(gain < 0, gain); // після прямого оцифрування тюнер запускається заново
    if (c == 1 || c == 9) synchronized (q) { q.clear(); }
  }
  static String tuner(int t) { String[] n = {"", "E4000", "FC0012", "FC0013", "FC2580", "R820T", "R828D"}; return t > 0 && t < n.length ? n[t] : "приймач"; }
  static void full(InputStream in, byte[] b, int n) throws Exception { int o = 0; while (o < n) { int r = in.read(b, o, n - o); if (r < 0) throw new Exception("з'єднання закрито"); o += r; } }
  synchronized void cmd(int c, int v) { if (tap != null && !Thread.currentThread().getName().equals("lan-sdr")) return; /* приймачем керує інший пристрій; своє повернемо в back() */ try { if (dev != null) { for (int i = 0; ; i++) try { local(c, v); fails = 0; break; } catch (RuntimeException e) { if (("" + e.getMessage()).startsWith("частота")) break; fails++; if (i > 1) break; } } else if (out != null) { byte[] b = {(byte) c, (byte) (v >>> 24), (byte) (v >>> 16), (byte) (v >>> 8), (byte) v}; out.write(b); out.flush(); } } catch (Exception ignored) {} }
  public void stop() { boolean was; synchronized (this) { was = on; on = false; gen++; out = null; try { if (sock != null) sock.close(); } catch (Exception ignored) {} sock = null; dev = null; stale = 262144 + 115200; } if (was) cb.state(0, "Відключено."); }

  // ---------- налаштування ----------
  /** Нижче 24 МГц: 0 — не приймає, 3 — RTL-SDR Blog V3 (пряме оцифрування), 4 — V4 (перетворювач у драйвері), 120 чи 125 — зовнішній конвертер, МГц. */
  volatile int hf; int ds = -1, sgn = 1;
  /** Настроїти приймач; режим прямого оцифрування перемикаємо лише за потреби. */
  void center(double c, double f) { int d = hf == 3 && f < 24e6 ? 2 : 0; if (d != ds) { ds = d; cmd(9, d); } cmd(1, (int) Math.round(c + (hf > 100 && f < 24e6 ? hf * 1e6 : 0))); skip = stale; }
  int ppm, gain = -1; volatile boolean dirty; double fq, ctr, off; int rate = FS; volatile boolean wfOn; String mode = "FM", dec = ""; boolean audio; double sq = 0;
  void applyGain() { cmd(8, 0); if (gain < 0) cmd(3, 0); else { cmd(3, 1); cmd(4, gain); } }
  public synchronized void gain(int g) { gain = g; applyGain(); }
  public synchronized void ppm(int p) { ppm = p; cmd(5, p); }
  /** f у герцах; dec: aprs, rs41 або порожньо; sq — поріг шумодава, дБ. */
  public synchronized void tune(double f, String m, String d, boolean au, double s) { sweep = null; boolean same = d.equals(dec) && m.equals(mode); fq = f; mode = m; dec = d; audio = au; sq = s; if (!same) dirty = true; rate(d.equals("adsb") ? 2000000 : FS); if (f <= 0) return; double o = f - ctr; if (wfOn && ctr > 0 && dec.isEmpty() && Math.abs(o) <= 430000 && Math.abs(o) > 15000 && f < 24e6 == ctr < 24e6) { off = o; sgn = 0; return; } retune(); }
  void rate(int r) { if (r != rate) { rate = r; cmd(2, r); skip = stale; } }
  /** Зсунути вікно водоспаду: c — центр, f — що слухаємо. */
  public synchronized void view(double c, double f) { if (sweep != null || c <= 500000 || Math.abs(f - c) > 430000) return; fq = f; ctr = c; off = f - c; sgn = 0; center(c, f); }
  void retune() { if (rate != FS) { sgn = 1; ctr = fq; center(fq, fq); return; } sgn = fq < 1e6 ? -1 : 1; off = sgn * FS / 4.0; ctr = fq - off; center(ctr, fq); }
  int skip;

  // ---------- сканер ----------
  /** Ділянка: {від, до, крок, ширина каналу}. */
  public static class Rng { double lo, hi, st, bw; String mode; boolean mute; Rng(double a, double b, double s, String m) { lo = a; hi = b; st = s; mode = m; bw = bw(m); } }
  static double bw(String m) { return m.equals("WFM") ? 180000 : m.equals("AM") ? 7000 : m.equals("USB") || m.equals("LSB") ? 2800 : 11000; }
  volatile Rng[] sweep; boolean listen; double thr = 10; int ri, st, quiet, held; double ci; final Set<Long> ban = Collections.synchronizedSet(new HashSet<>()); final Map<Long, Integer> rest = new HashMap<>(); final ArrayDeque<double[]> cand = new ArrayDeque<>(); volatile boolean nextReq, hold; int sweeps;
  /** Сканер цифрових рацій: на кожному сигналі визначає вид зв'язку. */
  public synchronized void scanDig(Rng[] r, double t) { digi = true; scan0(r, true, t, "dig"); } volatile boolean digi; Dig dig;
  public synchronized void scan(Rng[] r, boolean li, double t) { digi = false; scan0(r, li, t, ""); }
  private void scan0(Rng[] r, boolean li, double t, String d) { listen = li; thr = t; ri = 0; ci = 0; st = 0; cand.clear(); rest.clear(); nextReq = hold = false; sweeps = 0; dec = d; audio = false; sweep = r.length == 0 ? null : r; dirty = true; rate(FS); if (sweep != null) step(); }
  public void next() { nextReq = true; hold = false; }
  static final double SPAN = 800000;
  void step() { Rng r = sweep[ri]; double c = Math.min(r.lo + SPAN / 2 + ci * SPAN, Math.max(r.hi - SPAN / 2, r.lo + SPAN / 2)); if (r.hi - r.lo <= SPAN) c = r.hi + 60000; cc = c; center(c, r.hi); st = 0; nav = 0; Arrays.fill(acc, 0); fp = 0; }
  double cc; // вузьку ділянку слухаємо збоку, щоб вона не потрапила на пік у центрі
  void advance() { Rng r = sweep[ri]; ci++; if (r.lo + ci * SPAN >= r.hi) { ci = 0; ri++; if (ri >= sweep.length) { ri = 0; sweeps++; rest.values().removeIf(v -> v < sweeps); } } step(); }
  void sweepDone() {
    Rng r = sweep[ri]; boolean wide = r.bw > 1e5; double fl = floor(wide ? .1 : .4); for (int i = -3; i <= 3; i++) acc[N / 2 + i] = Math.min(acc[N / 2 + i], (acc[N / 2 - 5] + acc[N / 2 + 5]) / 2); double nb = r.bw / BIN; boolean usb = r.mode.equals("USB"), lsb = r.mode.equals("LSB"); List<double[]> l = new ArrayList<>();
    double a = Math.max(r.lo, cc - FS * .44), b = Math.min(r.hi, cc + FS * .44);
    for (double f = r.lo + Math.ceil((a - r.lo) / r.st) * r.st; f <= b + 1; f += r.st) { double m = usb ? f + 1500 : lsb ? f - 1500 : f; if (!wide && Math.abs(m - cc) < r.bw / 2 + 2500) continue; double p = band(m - cc, r.bw); l.add(new double[]{f, 10 * Math.log10(p / (fl * nb) + 1e-9)}); }
    List<double[]> o = new ArrayList<>(); l.sort((x, y) -> Double.compare(y[1], x[1])); for (double[] x : l) { if (x[1] < thr || o.size() > 30) break; boolean ok = !ban.contains(Math.round(x[0] / 1000)); for (double[] y : o) if (Math.abs(y[0] - x[0]) < r.bw * 1.6) ok = false; if (ok) o.add(x); }
    int w = (int) ((b - a) / BIN), g = Math.max(1, w / 160); float[] s = new float[Math.max(1, w / g)]; int i0 = (int) ((a - cc) / BIN) + N / 2; for (int i = 0; i < s.length; i++) { double m = 0; for (int j = 0; j < g; j++) m = Math.max(m, acc[Math.min(N - 1, Math.max(0, i0 + i * g + j))]); s[i] = (float) (10 * Math.log10(m / fl + 1e-9)); }
    cb.spec(a, b, s); double[] pf = new double[o.size()], ps = new double[o.size()]; for (int i = 0; i < pf.length; i++) { pf[i] = o.get(i)[0]; ps[i] = o.get(i)[1]; } cb.peaks(pf, ps);
    cand.clear(); if (listen && !r.mute) for (double[] x : o) if (!rest.containsKey(Math.round(x[0] / 1000))) cand.add(x); pick();
  }
  void pick() { double[] c = cand.poll(); if (c == null) { advance(); return; } fq = c[0]; mode = sweep[ri].mode; build(); retune(); st = 1; quiet = held = 0; audio = false; }
  /** Викликається кожні 100 мс, коли сканер стоїть на частоті. */
  void park(double snr) {
    if (st == 1) { if (snr < thr - 2) { if (!digi || ++held > 3) pick(); return; } /* DMR передає імпульсами: один тихий вимір ще нічого не означає */ held = 0; st = 2; audio = !digi; sq = thr - 4; nextReq = false; if (digi) cb.msg("dgh", hz(fq) + "|" + Math.round(snr) + "|1"); else cb.hit(fq, snr, mode, true); return; }
    held++; quiet = snr < thr - 4 ? quiet + 1 : 0; boolean stuck = held > 300 && !hold; // пів хвилини без паузи — радше завада: лишаємо в спокої на 20 проходів
    if (digi) { boolean f = dig != null && dig.type != null, no = !f && held > 25, end = quiet > (f ? 15 : 8); if (nextReq || !hold && (no || end || held > 100)) { rest.put(Math.round(fq / 1000), sweeps + (nextReq || no ? 20 : 2)); nextReq = false; cb.msg("dgh", hz(fq) + "|" + Math.round(snr) + "|" + (f ? "0" : no ? "?" : "-")); pick(); } return; }
    if (nextReq || stuck || quiet > 20 && !hold) { if (nextReq || stuck) rest.put(Math.round(fq / 1000), sweeps + 20); nextReq = false; audio = false; cb.hit(fq, snr, mode, false); pick(); }
  }

  // ---------- спектр ----------
  final float[] win = new float[N], fr = new float[N], fi = new float[N]; final double[] acc = new double[N]; int fp, nav;
  void fft() {
    float[] a = fr, b = fi; for (int i = 1, j = 0; i < N; i++) { int k = N >> 1; for (; (j & k) != 0; k >>= 1) j ^= k; j ^= k; if (i < j) { float t = a[i]; a[i] = a[j]; a[j] = t; t = b[i]; b[i] = b[j]; b[j] = t; } }
    for (int l = 2; l <= N; l <<= 1) { int h = l >> 1, s = N / l; for (int k = 0; k < h; k++) { float c = COS[k * s], d = -SIN[k * s]; for (int i = k; i < N; i += l) { int q = i + h; float x = a[q] * c - b[q] * d, y = a[q] * d + b[q] * c; a[q] = a[i] - x; b[q] = b[i] - y; a[i] += x; b[i] += y; } } }
    for (int i = 0; i < N; i++) acc[i ^ N / 2] += a[i] * a[i] + b[i] * b[i]; nav++;
  }
  static final float[] COS = new float[N], SIN = new float[N]; static { for (int i = 0; i < N; i++) { COS[i] = (float) Math.cos(2 * Math.PI * i / N); SIN[i] = (float) Math.sin(2 * Math.PI * i / N); } }
  /** Рівень шуму в одній смужці: нижня частина розподілу, щоб сигнали його не піднімали. */
  double floor() { return floor(.4); }
  double floor(double k) { double[] c = Arrays.copyOfRange(acc, N / 10, N - N / 10); Arrays.sort(c); return Math.max(1e-12, c[(int) (c.length * k)] / (k < .2 ? .65 : 1)); }
  double band(double off, double bw) { double p = 0; int a = (int) Math.round((off - bw / 2) / BIN) + N / 2, b = (int) Math.round((off + bw / 2) / BIN) + N / 2; for (int i = Math.max(0, a); i <= Math.min(N - 1, b); i++) p += acc[i]; return p; }

  // ---------- канал: 960k → 240k → 48k ----------
  static float[] fir(int n, double fc) { float[] h = new float[n]; double s = 0; for (int i = 0; i < n; i++) { double x = i - (n - 1) / 2.0, w = .54 - .46 * Math.cos(2 * Math.PI * i / (n - 1)), v = (x == 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * x) / (Math.PI * x)) * w; h[i] = (float) v; s += v; } for (int i = 0; i < n; i++) h[i] /= s; return h; }
  static class Dec { final float[] h, a, b; final int m; int p, c; float re, im; Dec(float[] h, int m) { this.h = h; this.m = m; a = new float[h.length * 2]; b = new float[h.length * 2]; }
    boolean put(float x, float y) { int n = h.length; a[p] = a[p + n] = x; b[p] = b[p + n] = y; if (++p == n) p = 0; if (++c < m) return false; c = 0; float r = 0, i = 0; for (int k = 0; k < n; k++) { r += h[k] * a[p + k]; i += h[k] * b[p + k]; } re = r; im = i; return true; } }
  double nco, cr = 1, ci2; Dec d1, d2, d3; boolean wfm; int ph; float lr, li; double afc, deemp, agc, dcA, hp; long n48; final short[] pc = new short[4800]; int pn; double lv, gate, wp; int ln, clip, seen; Afsk afsk; Gfsk gfsk; SdrDec.Adsb adsb; SdrDec.Ais ais; SdrDec.Burst ook; Lrpt.Run lrp; SdrDec.Rds rds; SdrDec.Tone tone; double nc = 1, ns; int nk, rawN, rawC;
  synchronized void reset() { build(); ph = 0; fp = 0; nav = 0; Arrays.fill(acc, 0); pn = 0; ln = 0; lv = 0; }
  static String hz(double f) { return String.valueOf(Math.round(f)); }
  void build() {
    dig = dec.equals("dig") ? new Dig(s -> cb.msg("dig", hz(fq) + "|" + s)) : null;
    boolean w = wfm = mode.equals("WFM") && dec.isEmpty(); d1 = new Dec(fir(33, (w || dec.equals("ook") || dec.equals("lrpt") ? 105000.0 : 60000.0) / FS), 4); d2 = new Dec(fir(121, (w ? 15000 : dec.equals("rs41") ? 7500 : dec.equals("aprs") || dec.equals("chk") ? 9000 : mode.equals("FM") ? 7000 : mode.equals("AM") ? 4200 : 5000) / 240000.0), 5); d3 = mode.endsWith("SB") ? new Dec(fir(129, 1300 / 48000.0), 1) : null;
    if (lrp != null) { lrp.close(); lrp = null; } if (dec.equals("lrpt")) { Lrpt l = new Lrpt(new Lrpt.Out() { public void line(int a, int y, byte[] p, long t) { cb.msg("lrl", a + "," + t + "," + SdrDec.b64(p)); } public void stat(int s, double h, int r, double e, double q, int g, int bd) { cb.msg("lrs", s + "," + Math.round(h) + "," + r + "," + Math.round(e * 1e4) / 1e4 + "," + Math.round(q * 1e3) / 1e3 + "," + g + "," + bd); } }); l.raw = cb.satOut(); lrp = new Lrpt.Run(l); }
    afsk = dec.equals("aprs") ? new Afsk(cb) : null; gfsk = dec.equals("rs41") ? new Gfsk(cb) : null; SdrDec.Out o = cb::msg; adsb = dec.equals("adsb") ? new SdrDec.Adsb(o) : null; ais = dec.equals("ais") ? new SdrDec.Ais(o) : null; ook = dec.equals("ook") ? new SdrDec.Burst(o, 240000) : null; rds = w ? new SdrDec.Rds(o) : null; tone = mode.equals("FM") && (dec.isEmpty() || dec.equals("chk")) ? new SdrDec.Tone(o) : null; afc = deemp = dcA = hp = gate = 0; agc = .01; dirty = false;
  }
  synchronized void feed(byte[] b) {
    if (skip > 0) { skip -= b.length; if (skip > 0) return; Arrays.fill(acc, 0); nav = fp = 0; pn = ln = 0; lv = 0; clip = 0; seen = 0; }
    if (dirty) build(); if (adsb != null) { adsb.put(b); for (int i = 0; i < b.length; i += 16) { int u = b[i] & 255; if (u == 0 || u == 255) rawC++; } if ((rawN += b.length) > 1000000) { cb.level(fq, 0, 0, (int) (16000L * rawC / rawN)); rawN = rawC = 0; } return; } boolean sw = sweep != null && st == 0;
    for (int i = 0; i < b.length; i += 2) {
      int u = b[i] & 255, w = b[i + 1] & 255; float x = (u - 127.4f) / 128, y = (w - 127.4f) / 128; if (u == 0 || u == 255 || w == 0 || w == 255) clip++; seen++;
      if (fp < N && (sw || nav < (wfOn ? 16 : 8))) { fr[fp] = x * win[fp]; fi[fp] = y * win[fp]; if (++fp == N) { fft(); fp = 0; if (sw && nav >= (digi ? 32 : 14)) { sweepDone(); return; } } }
      if (sw || fq == 0) continue;
      float r, m; if (sgn == 0) { if (nk == 0) { nco = 2 * Math.PI * off / FS; cr = Math.cos(nco); ci2 = Math.sin(nco); double g = Math.hypot(nc, ns); nc /= g; ns /= g; } nk = nk + 1 & 1023; r = (float) (x * nc + y * ns); m = (float) (y * nc - x * ns); double t = nc * cr - ns * ci2; ns = ns * cr + nc * ci2; nc = t; } else { if (sgn < 0) y = -y; switch (ph++ & 3) { case 0: r = x; m = y; break; case 1: r = y; m = -x; break; case 2: r = -x; m = -y; break; default: r = -y; m = x; } if (sgn < 0) m = -m; } // −fs/4; для найнижчих частот приймач стоїть вище за сигнал
      if (!d1.put(r, m)) continue; if (ais != null) ais.put(d1.re, d1.im); if (ook != null) ook.put(d1.re, d1.im); if (lrp != null) lrp.put(d1.re, d1.im); if (dig != null) dig.iq(d1.re, d1.im);
      if (wfm) { float p = d1.re, q = d1.im; double d = Math.atan2(q * lr - p * li, p * lr + q * li); lr = p; li = q; wp = p * p + q * q; if (rds != null) rds.put(d); if (d2.put((float) d, 0) && chan(d2.re, 0)) return; continue; }
      if (d2.put(d1.re, d1.im) && chan(d2.re, d2.im)) return;
    }
  }
  boolean chan(float r, float i) {
    double p = wfm ? wp : r * r + i * i; lv += p; double au = 0; boolean ssb = d3 != null;
    if (wfm) { deemp += (r - deemp) * .34; hp += (deemp - hp) * .004; au = (deemp - hp) * .4; }
    else if (gfsk != null || afsk != null || mode.equals("FM")) {
      double d = Math.atan2(i * lr - r * li, r * lr + i * li); lr = r; li = i; afc += (d - afc) * .001; double z = d - afc;
      if (dig != null) dig.put(d); if (tone != null) tone.put(d); if (gfsk != null) gfsk.put(z); if (afsk != null) afsk.put(z); deemp += (d - deemp) * .12; hp += (deemp - hp) * .02; au = (deemp - hp) * 1.6;
    } else if (!ssb) { double e = Math.sqrt(p); dcA += (e - dcA) * .003; au = (e - dcA) / Math.max(1e-4, dcA) * .5; }
    else { boolean lsb = mode.equals("LSB"); int k = (int) (n48 % 32); double c = CS[k], s = lsb ? -CS[(k + 24) & 31] : CS[(k + 24) & 31]; d3.put((float) (r * c + i * s), (float) (i * c - r * s)); double v = d3.re * c - d3.im * s; agc = Math.max(Math.abs(v), agc * .99995); au = v / Math.max(1e-4, agc) * .6; }
    n48++; if (pn == pc.length) pn = 0; pc[pn++] = (short) (Math.max(-1, Math.min(1, au * gate)) * 28000); if (++ln < 4800) return false;
    double fl = floor(wfm ? .1 : .4), q = nav > 0 ? 10 * Math.log10(band((mode.equals("USB") ? 1500 : mode.equals("LSB") ? -1500 : 0) + off, dec.isEmpty() ? bw(mode) : 11000) / (fl * bw(dec.isEmpty() ? mode : "FM") / BIN) + 1e-9) : 0;
    boolean op = q >= sq; if (audio && (op || gate > 0)) cb.pcm(pc, pn); gate = audio && op ? 1 : 0; pn = 0; cb.level(fq, q, 10 * Math.log10(lv / ln + 1e-12), seen == 0 ? 0 : (int) (1000L * clip / seen)); ln = 0; lv = 0; clip = seen = 0; if (wfOn && sweep == null && nav > 0) { byte[] w = new byte[N]; for (int j = 0; j < N; j++) w[j] = (byte) Math.max(0, Math.min(255, (10 * Math.log10(acc[j] / nav + 1e-9) + 30) * 2.8)); cb.wf(ctr, w); } Arrays.fill(acc, 0); nav = 0; fp = 0;
    if (sweep != null) { park(q); return st == 0 || skip > 0; } return false;
  }
  static final double[] CS = new double[32]; static { for (int i = 0; i < 32; i++) CS[i] = Math.cos(2 * Math.PI * i / 32); } // 1500 Гц при 48 кГц

  /** Тактова синхронізація: перехід через нуль має бути посередині між відліками. */
  static class Clk { final double st; double ph; boolean last; Clk(double s) { st = s; } boolean put(boolean b) { if (b != last) { last = b; ph -= ph * .12; } ph += st; if (ph >= .5) { ph -= 1; return true; } return false; } }
  /** AFSK 1200 (Bell 202) → кадри AX.25 з правильною контрольною сумою. */
  static class Afsk {
    static final int W = 40; static final double[] G = {.3, .5, .75, 1.1, 1.7, 2.6}; final double[][] r = new double[4][W]; final double[] s = new double[4]; int p; long n; double hp; final Cb cb; final Slc[] sl = new Slc[G.length]; long bits; int lastCrc; long lastAt = -99999;
    Afsk(Cb c) { cb = c; for (int i = 0; i < sl.length; i++) sl[i] = new Slc(); }
    void put(double x) {
      hp += (x - hp) * .03; x -= hp; double a = 2 * Math.PI * (n * 1200 % 48000) / 48000, b = 2 * Math.PI * (n * 2200 % 48000) / 48000; n++; double[] v = {x * Math.cos(a), x * Math.sin(a), x * Math.cos(b), x * Math.sin(b)};
      for (int i = 0; i < 4; i++) { s[i] += v[i] - r[i][p]; r[i][p] = v[i]; } if (++p == W) p = 0; double m = Math.hypot(s[0], s[1]), q = Math.hypot(s[2], s[3]); for (int i = 0; i < sl.length; i++) sl[i].put(m > q * G[i]);
    }
    class Slc { final Clk c = new Clk(1200 / 48000.0); boolean prev; int sh, ones, nb, cur, len; final byte[] f = new byte[400];
      void put(boolean v) { if (!c.put(v)) return; int bit = v == prev ? 1 : 0; prev = v; sh = sh >> 1 | bit << 7; if (sh == 0x7E) { end(); nb = cur = len = ones = 0; return; }
        if (bit == 1) { if (++ones > 6) { len = 0; nb = -9999; } } else { boolean st = ones == 5; ones = 0; if (st) return; } if (nb < 0) { return; } cur = cur >> 1 | bit << 7; if (++nb == 8) { nb = 0; if (len < f.length) f[len++] = (byte) cur; cur = 0; } }
      void end() { if (len < 18) return; int k = 0xFFFF; for (int i = 0; i < len; i++) { k ^= f[i] & 255; for (int j = 0; j < 8; j++) k = (k & 1) != 0 ? k >> 1 ^ 0x8408 : k >> 1; } if (k != 0xF0B8) return; int h = Arrays.hashCode(Arrays.copyOf(f, len)); if (h == lastCrc && n - lastAt < 4800) return; lastCrc = h; lastAt = n; cb.ax25(Arrays.copyOf(f, len - 2)); } }
  }
  /** Vaisala RS41: GFSK 4800 біт/с. Опис кадру — за проєктом rs1729/RS. */
  static class Gfsk {
    static final String H = "0000100001101101010100111000100001000100011010010100100000011111"; static final long HL = Long.parseUnsignedLong(H, 2);
    static final int[] M = {0x96, 0x83, 0x3E, 0x51, 0xB1, 0x49, 0x08, 0x98, 0x32, 0x05, 0x59, 0x0E, 0xF9, 0x44, 0xC6, 0x26, 0x21, 0x60, 0xC2, 0xEA, 0x79, 0x5D, 0x6D, 0xA1, 0x54, 0x69, 0x47, 0x0C, 0xDC, 0xE8, 0x5C, 0xF1, 0xF7, 0x76, 0x82, 0x7F, 0x07, 0x99, 0xA2, 0x2C, 0x93, 0x7C, 0x30, 0x63, 0xF5, 0x10, 0x2E, 0x61, 0xD0, 0xBC, 0xB4, 0xB6, 0x06, 0xAA, 0xF4, 0x23, 0x78, 0x6E, 0x3B, 0xAE, 0xBF, 0x7B, 0x4C, 0xC1};
    final Cb cb; final double[] w = new double[10]; int p; double s; final Clk c = new Clk(.1); long sh; int nb, cur, len = -1; boolean inv; final byte[] f = new byte[518]; Gfsk(Cb c) { cb = c; }
    void put(double x) { s += x - w[p]; w[p] = x; if (++p == 10) p = 0; if (!c.put(s > 0)) return; int b = s > 0 ? 1 : 0; sh = sh << 1 | b;
      if (len < 0) { int e = Long.bitCount(sh ^ HL); if (e <= 5 || e >= 59) { inv = e >= 59; len = 8; nb = cur = 0; for (int i = 0; i < 8; i++) f[i] = 0; } return; }
      cur |= (inv ? 1 - b : b) << nb; if (++nb < 8) return; f[len] = (byte) (cur ^ M[len & 63]); nb = cur = 0; len++; if (len == 320 && (f[56] & 255) != 0xF0 || len == 518) { cb.rs41(Arrays.copyOf(f, len)); len = -1; } }
  }
}
