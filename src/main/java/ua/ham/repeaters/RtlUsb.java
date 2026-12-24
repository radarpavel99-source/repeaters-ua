/*
 * Приймач RTL-SDR (RTL2832U + R820T/R820T2/R828D, зокрема RTL-SDR Blog V3, V4 і V4L) через USB без окремого драйвера.
 * Переписано на Java з librtlsdr, гілка RTL-SDR Blog (https://github.com/rtlsdrblog/rtl-sdr-blog):
 *   Copyright (C) 2012-2014 Steve Markgraf <steve@steve-m.de>
 *   Copyright (C) 2012 Dimitri Stolnikov <horiz0n@gmx.net>
 *   Copyright (C) 2013 Mauro Carvalho Chehab <mchehab@redhat.com>
 * Зміни: перенесено на Java, лишено тільки тюнери Rafael Micro, грудень 2026.
 *
 * This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public
 * License as published by the Free Software Foundation, either version 2 of the License, or (at your option) any later
 * version. This program is distributed WITHOUT ANY WARRANTY. See LICENSE-GPL-2.0.txt.
 */
package ua.ham.repeaters;

public class RtlUsb {
  /** Керуючі запити USB. Повертає кількість байтів або від'ємне число. */
  public interface Io { int ctl(int type, int value, int index, byte[] d, int len); }
  static final int USBB = 1, SYSB = 2, IICB = 6, R820T = 5, R828D = 6;
  static final int[][] IDS = {{0x0bda, 0x2832}, {0x0bda, 0x2838}, {0x0413, 0x6680}, {0x0413, 0x6f0f}, {0x0458, 0x707f}, {0x0ccd, 0x00a9}, {0x0ccd, 0x00b3}, {0x0ccd, 0x00b4}, {0x0ccd, 0x00b5}, {0x0ccd, 0x00b7}, {0x0ccd, 0x00b8}, {0x0ccd, 0x00b9}, {0x0ccd, 0x00c0}, {0x0ccd, 0x00c6}, {0x0ccd, 0x00d3}, {0x0ccd, 0x00d7}, {0x0ccd, 0x00e0}, {0x1554, 0x5020}, {0x15f4, 0x0131}, {0x15f4, 0x0133}, {0x185b, 0x0620}, {0x185b, 0x0650}, {0x185b, 0x0680}, {0x1b80, 0xd393}, {0x1b80, 0xd394}, {0x1b80, 0xd395}, {0x1b80, 0xd397}, {0x1b80, 0xd398}, {0x1b80, 0xd39d}, {0x1b80, 0xd3a4}, {0x1b80, 0xd3a8}, {0x1b80, 0xd3af}, {0x1b80, 0xd3b0}, {0x1b80, 0xd3b1}, {0x1d19, 0x1101}, {0x1d19, 0x1102}, {0x1d19, 0x1103}, {0x1d19, 0x1104}, {0x1f4d, 0xa803}, {0x1f4d, 0xb803}, {0x1f4d, 0xc803}, {0x1f4d, 0xd286}, {0x1f4d, 0xd803}};
  public static boolean known(int v, int p) { for (int[] x : IDS) if (x[0] == v && x[1] == p) return true; return false; }
  static class Err extends RuntimeException { Err(String s) { super(s); } }

  final Io io; final boolean v4, v4l; int tuner; double xtal = 28800000, tunXtal = 28800000; int corr, rate, ds, dsMode; long freq; boolean forceBt;
  RtlUsb(Io io, String man, String prod) { this.io = io; boolean b = "RTLSDRBlog".equals(man); v4 = b && "Blog V4".equals(prod); v4l = b && "Blog V4L".equals(prod); }
  public String model() { return v4 ? "RTL-SDR Blog V4" : v4l ? "RTL-SDR Blog V4 Lite" : tuner == R828D ? "RTL-SDR, тюнер R828D" : "RTL-SDR, тюнер R820T"; }

  // ---------- регістри RTL2832U ----------
  int wa(int block, int addr, byte[] d, int len) { return io.ctl(0x40, addr, block << 8 | 0x10, d, len); }
  int ra(int block, int addr, byte[] d, int len) { return io.ctl(0xC0, addr, block << 8, d, len); }
  static byte[] val(int v, int len) { return len == 1 ? new byte[]{(byte) v, (byte) v} : new byte[]{(byte) (v >> 8), (byte) v}; }
  int wr(int block, int addr, int v, int len) { return wa(block, addr, val(v, len), len); }
  int rd(int block, int addr) { byte[] d = new byte[2]; if (ra(block, addr, d, 1) < 0) throw new Err("немає відповіді від приймача"); return d[0] & 255; }
  void dw(int page, int addr, int v, int len) { int r = io.ctl(0x40, addr << 8 | 0x20, 0x10 | page, val(v, len), len); io.ctl(0xC0, 0x01 << 8 | 0x20, 0x0a, new byte[2], 1); if (r != len) throw new Err("запис у приймач не вдався"); }
  int gpio(int g, boolean on) { int m = 1 << g; int r = rd(SYSB, 0x3004); wr(SYSB, 0x3004, r & ~m, 1); r = rd(SYSB, 0x3003); wr(SYSB, 0x3003, r | m, 1); r = rd(SYSB, 0x3001); return wr(SYSB, 0x3001, on ? r | m : r & ~m, 1); }
  void rep(boolean on) { dw(1, 0x01, on ? 0x18 : 0x10, 1); }
  int probe(int i2c, int reg) { byte[] d = {(byte) reg, 0}; wa(IICB, i2c, d, 1); d[0] = 0; ra(IICB, i2c, d, 1); return d[0] & 255; }

  static final int[] FIR = {-54, -36, -41, -40, -32, -14, 14, 53, 101, 156, 215, 273, 327, 372, 404, 421};
  void baseband() {
    wr(USBB, 0x2000, 0x09, 1); wr(USBB, 0x2158, 0x0002, 2); wr(USBB, 0x2148, 0x1002, 2); wr(SYSB, 0x300b, 0x22, 1); wr(SYSB, 0x3000, 0xe8, 1);
    dw(1, 0x01, 0x14, 1); dw(1, 0x01, 0x10, 1); dw(1, 0x15, 0, 1); dw(1, 0x16, 0, 2); for (int i = 0; i < 6; i++) dw(1, 0x16 + i, 0, 1);
    int[] f = new int[20]; for (int i = 0; i < 8; i++) f[i] = FIR[i]; for (int i = 0; i < 8; i += 2) { int a = FIR[8 + i], b = FIR[9 + i], k = 8 + i * 3 / 2; f[k] = a >> 4; f[k + 1] = a << 4 | b >> 8 & 15; f[k + 2] = b; } for (int i = 0; i < 20; i++) dw(1, 0x1c + i, f[i] & 255, 1);
    dw(0, 0x19, 0x05, 1); dw(1, 0x93, 0xf0, 1); dw(1, 0x94, 0x0f, 1); dw(1, 0x11, 0, 1); dw(1, 0x04, 0, 1); dw(0, 0x61, 0x60, 1); dw(0, 0x06, 0x80, 1); dw(1, 0xb1, 0x1b, 1); dw(0, 0x0d, 0x83, 1);
  }
  void ifFreq(double f) { int v = (int) (-(f * (1 << 22) / Math.floor(xtal * (1 + corr / 1e6)))); dw(1, 0x19, v >> 16 & 0x3f, 1); dw(1, 0x1a, v >> 8 & 255, 1); dw(1, 0x1b, v & 255, 1); }
  void ppmReg() { int o = (int) (-corr * 16777216.0 / 1e6); dw(1, 0x3f, o & 255, 1); dw(1, 0x3e, o >> 8 & 0x3f, 1); }
  long tx() { return (long) (tunXtal * (1 + corr / 1e6)); }

  public void open() {
    if (wr(USBB, 0x2000, 0x09, 1) < 0) throw new Err("приймач не відповідає. Витягніть його й вставте знову");
    baseband(); rep(true); if (probe(0xc8, 0x02) == 0x40) tuner = 1; else if (probe(0xc6, 0) == 0xa3) tuner = 3; else if (probe(0x34, 0) == 0x69) tuner = R820T; else if (probe(0x74, 0) == 0x69) tuner = R828D;
    if (tuner < R820T) throw new Err("у цьому приймачі тюнер, який застосунок не підтримує. Підключіть його через комп'ютер");
    if (tuner == R828D && !v4) tunXtal = 16000000; dw(1, 0xb1, 0x1a, 1); dw(0, 0x08, 0x4d, 1); ifFreq(3570000); dw(1, 0x15, 0x01, 1);
    byte[] e = new byte[256], o = {0}; boolean ok = wa(IICB, 0xa0, o, 1) >= 0; for (int i = 0; ok && i < 256; i++) { ok = ra(IICB, 0xa0, o, 1) == 1; e[i] = o[0]; } // біт у пам'яті приймача: живлення антени завжди ввімкнене
    if (ok && (e[7] & 2) == 0) { forceBt = true; gpio(0, true); } init(); rep(false);
  }
  public void close() { try { rep(true); standby(); rep(false); wr(SYSB, 0x3000, 0x20, 1); } catch (Err ignored) {} }
  public void resetBuffer() { wr(USBB, 0x2148, 0x1002, 2); wr(USBB, 0x2148, 0x0000, 2); }

  // ---------- налаштування ----------
  public void sampleRate(int sr) {
    long k = (long) (xtal * (1 << 22) / sr) & 0x0ffffffcL, real = k | (k & 0x08000000L) << 1; rate = (int) (xtal * (1 << 22) / real);
    rep(true); bandwidth(rate); rep(false); dw(1, 0x9f, (int) (k >> 16) & 0xffff, 2); dw(1, 0xa1, (int) k & 0xffff, 2); ppmReg(); dw(1, 0x01, 0x14, 1); dw(1, 0x01, 0x10, 1);
  }
  public void center(long f) {
    int last = ds; if (dsMode == 0) ds = f < 24000000 && tuner == R820T && !v4l ? 2 : 0;
    try { if (ds != 0) { rep(false); ifFreq(f); } else { rep(true); tune(f); } freq = f; } catch (Err e) { freq = 0; if (last == ds) throw e; } if (last != ds) direct(ds);
  }
  public void ppm(int p) { if (corr == p) return; corr = p; ppmReg(); if (freq != 0) center(freq); }
  public void agc(boolean on) { dw(0, 0x19, on ? 0x25 : 0x05, 1); }
  public void directSampling(int on) { dsMode = on; direct(on); }
  void direct(int on) {
    if (on != 0) { rep(true); standby(); rep(false); dw(1, 0xb1, 0x1a, 1); dw(1, 0x15, 0, 1); dw(0, 0x08, 0x4d, 1); dw(0, 0x06, on > 1 ? 0x90 : 0x80, 1); ds = on; }
    else { rep(true); init(); rep(false); ifFreq(3570000); dw(1, 0x15, 1, 1); dw(0, 0x06, 0x80, 1); ds = 0; } center(freq);
  }

  // ---------- тюнер R820T/R828D ----------
  static final int[] INIT = {0x83, 0x30, 0x75, 0xc0, 0x40, 0xd6, 0x6c, 0xf5, 0x63, 0x75, 0x68, 0x6c, 0x83, 0x80, 0x00, 0x0f, 0x00, 0xc0, 0x30, 0x48, 0xcc, 0x60, 0x00, 0x54, 0xae, 0x4a, 0xc0, 0, 0, 0};
  /** Від якої частоти (МГц), open_d, rf_mux_ploy, tf_c. */
  static final int[][] RNG = {{0, 8, 2, 0xdf}, {50, 8, 2, 0xbe}, {55, 8, 2, 0x8b}, {60, 8, 2, 0x7b}, {65, 8, 2, 0x69}, {70, 8, 2, 0x58}, {75, 0, 2, 0x44}, {80, 0, 2, 0x44}, {90, 0, 2, 0x34}, {100, 0, 2, 0x34}, {110, 0, 2, 0x24}, {120, 0, 2, 0x24}, {140, 0, 2, 0x14}, {180, 0, 2, 0x13}, {220, 0, 2, 0x13}, {250, 0, 2, 0x11}, {280, 0, 2, 0}, {310, 0, 0x41, 0}, {450, 0, 0x41, 0}, {588, 0, 0x40, 0}, {650, 0, 0x40, 0}};
  final int[] reg = new int[30]; int input, intFreq, calCode; boolean lock, ready;
  int i2c() { return tuner == R828D ? 0x74 : 0x34; }
  void tw(int r, int... v) { for (int i = 0; i < v.length; i++) if (r + i - 5 < 30) reg[r + i - 5] = v[i] & 255; for (int p = 0; p < v.length; p += 7) { int n = Math.min(7, v.length - p); byte[] b = new byte[n + 1]; b[0] = (byte) (r + p); for (int i = 0; i < n; i++) b[i + 1] = (byte) v[p + i]; if (wa(IICB, i2c(), b, n + 1) != n + 1) throw new Err("тюнер не відповідає"); } }
  void tm(int r, int v, int m) { tw(r, reg[r - 5] & ~m | v & m); }
  int[] tr(int n) { byte[] b = {0}; if (wa(IICB, i2c(), b, 1) != 1) throw new Err("тюнер не відповідає"); b = new byte[n]; if (ra(IICB, i2c(), b, n) != n) throw new Err("тюнер не відповідає"); int[] o = new int[n]; for (int i = 0; i < n; i++) o[i] = Integer.reverse(b[i]) >>> 24; return o; }
  void mux(long f) { long m = f / 1000000; int i = 0; while (i < RNG.length - 1 && m >= RNG[i + 1][0]) i++; int[] r = RNG[i]; tm(0x17, r[1], 0x08); tm(0x1a, r[2], 0xc3); tw(0x1b, r[3]); tm(0x10, 0, 0x0b); tm(0x08, 0, 0x3f); tm(0x09, 0, 0x3f); }
  void pll(long f) {
    long ref = tx(), khz = (f + 500) / 1000, refK = (ref + 500) / 1000; int mix = 2, div = 0, pow = tuner == R828D || v4l ? 1 : 2;
    tm(0x10, 0, 0x10); tm(0x1a, 0, 0x0c); tm(0x12, 0x06, 0xff); for (; mix <= 64; mix <<= 1) if (khz * mix >= 1770000 && khz * mix < 3540000) { for (int b = mix; b > 2; b >>= 1) div++; break; }
    int fine = tr(5)[4] >> 4 & 3; if (fine > pow) div--; else if (fine < pow) div++; tm(0x10, div << 5, 0xe0);
    long vco = f * mix; int n = (int) (vco / (2 * ref)) & 255; long fra = (vco - 2 * ref * n) / 1000; if (n > 128 / pow - 1) throw new Err("частота поза межами приймача");
    int ni = (n - 13) / 4, si = n - 4 * ni - 13; tw(0x14, ni + (si << 6) & 255); tm(0x12, fra == 0 ? 0x08 : 0, 0x18);
    int sd = 2, sdm = 0; while (fra > 1) { if (fra > 2 * refK / sd) { sdm += 32768 / (sd / 2); fra -= 2 * refK / sd; if (sd >= 0x8000) break; } sd <<= 1; } tw(0x16, sdm >> 8 & 255); tw(0x15, sdm & 255);
    lock = false; for (int i = 0; i < 2 && !lock; i++) { lock = (tr(3)[2] & 0x40) != 0; if (!lock && i == 0) tm(0x12, 0x06, 0xff); } if (lock) tm(0x1a, 0x08, 0x08);
  }
  void init() {
    tw(0x05, INIT); System.arraycopy(INIT, 0, reg, 0, 30); tm(0x0c, 0, 0x0f); tm(0x13, 49, 0x3f); tm(0x1d, 0, 0x38); intFreq = 3570000;
    for (int i = 0; i < 2; i++) { tm(0x0b, 0x6b, 0x60); tm(0x0f, 4, 4); tm(0x10, 0, 3); pll(56000000); if (!lock) break; tm(0x0b, 0x10, 0x10); tm(0x0b, 0, 0x10); tm(0x0f, 0, 4); calCode = tr(5)[4] & 15; if (calCode != 0 && calCode != 15) break; }
    if (lock) { if (calCode == 15) calCode = 0; tm(0x0a, 0x10 | calCode, 0x1f); tm(0x0b, 0x6b, 0xef); tm(0x07, 0, 0x80); tm(0x06, 0x30, 0x30); tm(0x1e, 0x60, 0x60); tm(0x05, 0x80, 0x80); tm(0x1f, 0, 0x80); tm(0x0f, 0, 0x80); tm(0x19, 0x60, 0x60); }
    tm(0x1d, 0xe5, 0xc7); tm(0x1c, 0x24, 0xf8); tw(0x0d, 0x53); tw(0x0e, 0x75); input = 0; tm(0x05, 0, 0x60); tm(0x06, 0, 0x08); tm(0x11, 0x38, 0x38); tm(0x17, 0xa0, 0x30); tm(0x0a, 0x40, 0x60);
    tm(0x1d, 0, 0x38); tm(0x1c, 0, 4); tm(0x06, 0, 0x40); tm(0x1a, 0x30, 0x30); tm(0x1d, 0x18, 0x38); tm(0x1c, 0x24, 4); tm(0x1e, 14, 0x1f); tm(0x1a, 0x20, 0x30); ready = true;
  }
  void standby() { if (!ready) return; int[][] s = {{0x06, 0xb1}, {0x05, 0xa0}, {0x07, 0x3a}, {0x08, 0x40}, {0x09, 0xc0}, {0x0a, 0x36}, {0x0c, 0x35}, {0x0f, 0x68}, {0x11, 0x03}, {0x17, 0xf4}, {0x19, 0x0c}}; for (int[] x : s) tw(x[0], x[1]); }
  static final int[] LNA = {0, 9, 13, 40, 38, 13, 31, 22, 26, 31, 26, 14, 19, 5, 35, 13}, MIX = {0, 5, 10, 10, 19, 9, 10, 25, 17, 10, 8, 16, 13, 6, 3, -8}, LP = {1700000, 1600000, 1550000, 1450000, 1200000, 900000, 700000, 550000, 450000, 350000};
  /** Підсилення в десятих дБ; auto — вирішує сам тюнер. */
  public void gain(boolean auto, int g) {
    rep(true); if (auto) { tm(0x05, 0, 0x10); tm(0x07, 0x10, 0x10); tm(0x0c, 0x0b, 0x9f); return; }
    tm(0x05, 0x10, 0x10); tm(0x07, 0, 0x10); tr(4); tm(0x0c, 0x08, 0x9f); int t = 0, l = 0, m = 0; for (int i = 0; i < 15; i++) { if (t >= g) break; t += LNA[++l]; if (t >= g) break; t += MIX[++m]; } tm(0x05, l, 15); tm(0x07, m, 15);
  }
  void bandwidth(int bw) {
    int a = 0x10, b; if (bw > 7000000) { b = 0x0b; intFreq = 4570000; } else if (bw > 6000000) { b = 0x2a; intFreq = 4570000; } else if (bw > LP[0] + 730000) { b = 0x6b; intFreq = 3570000; }
    else { a = 0; b = 0x80; intFreq = 2300000; int real = 0; if (bw > LP[0] + 350000) { bw -= 380000; intFreq += 380000; real += 380000; } else b |= 0x20; if (bw > LP[0]) { bw -= 350000; intFreq += 350000; real += 350000; } else b |= 0x40; int i = 0; while (i < LP.length && bw <= LP[i]) i++; i--; b |= 15 - i; real += LP[i]; intFreq -= real / 2; }
    tm(0x0a, a, 0x10); tm(0x0b, b, 0xef); ifFreq(intFreq); center(freq);
  }
  void tune(long f) {
    long up = (v4 || v4l) && f < 28800000 ? f + 28800000 : f, lo = up + intFreq; mux(lo); tm(0x0c, 0x08, 0x9f); pll(lo); if (!lock) return;
    if (v4 || v4l) {
      int band = f <= 28800000 ? 1 : v4 && f < 250000000 ? 2 : 3; if (v4) tm(0x17, f <= 2200000 || f >= 85000000 && f <= 112000000 || f >= 172000000 && f <= 242000000 ? 0 : 0x08, 0x08); if (band == 1) { tm(0x1a, 0x40, 0xc3); tw(0x1b, 0); }
      if (band != input) { input = band; if (v4) tm(0x06, band == 1 ? 0x08 : 0, 0x08); gpio(5, band != 1); tm(0x05, band == (v4 ? 2 : 1) ? 0x40 : 0, 0x40); tm(0x05, band == 3 ? 0 : 0x20, 0x20); }
    } else if (tuner == R828D) { int in = f > 345000000 ? 0 : 0x60; if (in != input) { input = in; tm(0x05, in, 0x60); } }
  }
}
