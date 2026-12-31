// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.security.MessageDigest;
import java.util.ArrayDeque;
import java.util.Arrays;
import java.util.zip.Deflater;

/** Прошивання ESP32 / S2 / S3 / C3 / C6 через вбудований ROM-завантажувач (протокол esptool, без stub). */
public class EspFlasher {
  public interface Io { void write(byte[] b) throws IOException; int read(byte[] b, int ms) throws IOException; void dtr(boolean v) throws IOException; void rts(boolean v) throws IOException; void baud(int b) throws IOException; }
  public interface Log { void msg(String s); void progress(int pct, String what); boolean stop(); }
  static final int BLK = 0x400;
  final Io io; final Log log; final boolean jtag;
  public String chip; public int chipId, flashMb;
  public EspFlasher(Io io, Log log, boolean jtag) { this.io = io; this.log = log; this.jtag = jtag; }

  // ---------- SLIP ----------
  final ArrayDeque<byte[]> frames = new ArrayDeque<>();
  final ByteArrayOutputStream cur = new ByteArrayOutputStream(); boolean in, escd; final byte[] rb = new byte[4096];
  byte[] frame(int ms) throws IOException {
    long end = System.nanoTime() + ms * 1000000L;
    while (true) {
      byte[] f = frames.poll(); if (f != null) return f;
      long left = (end - System.nanoTime()) / 1000000L; if (left <= 0) return null;
      if (log.stop()) throw new IOException("Зупинено");
      int n = io.read(rb, (int) Math.min(left + 1, 200));
      for (int i = 0; i < n; i++) {
        int c = rb[i] & 255;
        if (c == 0xC0) { if (in && cur.size() > 0) { frames.add(cur.toByteArray()); in = false; } else in = true; cur.reset(); escd = false; }
        else if (in) { if (escd) { cur.write(c == 0xDC ? 0xC0 : c == 0xDD ? 0xDB : c); escd = false; } else if (c == 0xDB) escd = true; else cur.write(c); }
      }
    }
  }
  void drain() throws IOException { frames.clear(); cur.reset(); in = false; escd = false; long t = System.currentTimeMillis() + 60; while (System.currentTimeMillis() < t) io.read(rb, 20); }
  static byte[] le(long... v) { byte[] b = new byte[v.length * 4]; for (int i = 0; i < v.length; i++) for (int k = 0; k < 4; k++) b[i * 4 + k] = (byte) (v[i] >> (8 * k)); return b; }
  static long u32(byte[] b, int o) { return (b[o] & 255L) | (b[o + 1] & 255L) << 8 | (b[o + 2] & 255L) << 16 | (b[o + 3] & 255L) << 24; }

  /** Повертає повний пакет відповіді (8 байт заголовка + дані). */
  byte[] cmd(int op, byte[] d, int chk, int ms) throws IOException {
    ByteArrayOutputStream p = new ByteArrayOutputStream();
    p.write(0); p.write(op); p.write(d.length); p.write(d.length >> 8); p.write(le(chk), 0, 4); p.write(d, 0, d.length);
    ByteArrayOutputStream o = new ByteArrayOutputStream(); o.write(0xC0);
    for (byte x : p.toByteArray()) { int c = x & 255; if (c == 0xC0) { o.write(0xDB); o.write(0xDC); } else if (c == 0xDB) { o.write(0xDB); o.write(0xDD); } else o.write(c); }
    o.write(0xC0); io.write(o.toByteArray());
    long end = System.currentTimeMillis() + ms;
    while (true) {
      byte[] f = frame((int) Math.max(1, end - System.currentTimeMillis()));
      if (f == null) return null;
      if (f.length >= 10 && f[0] == 1 && (f[1] & 255) == op) return f;
    }
  }
  byte[] ok(String what, int op, byte[] d, int chk, int ms, int respLen) throws IOException {
    byte[] r = cmd(op, d, chk, ms);
    if (r == null) throw new IOException("Плата не відповіла: " + what);
    if (r.length < 8 + respLen + 2 || r[8 + respLen] != 0) throw new IOException("Плата відхилила команду: " + what + " (код " + (r.length > 9 + respLen ? r[9 + respLen] & 255 : r.length > 9 ? r[9] & 255 : -1) + ")");
    return r;
  }
  long reg(long a) throws IOException { return u32(ok("читання регістра", 0x0A, le(a), 0, 3000, 0), 4); }
  void wreg(long a, long v) throws IOException { ok("запис регістра", 0x09, le(a, v, 0xFFFFFFFFL, 0), 0, 3000, 0); }
  static void nap(int ms) { try { Thread.sleep(ms); } catch (InterruptedException ignored) {} }

  // ---------- підключення ----------
  void resetBoot(int hold) throws IOException {
    if (jtag) {
      io.rts(false); io.dtr(false); nap(100); io.dtr(true); io.rts(false); nap(100);
      io.rts(true); io.dtr(false); io.rts(true); nap(100); io.dtr(false); io.rts(false);
    } else {
      io.dtr(false); io.rts(true); nap(100); io.dtr(true); io.rts(false); nap(hold); io.dtr(false);
    }
  }
  boolean sync() throws IOException {
    byte[] d = new byte[36]; d[0] = 7; d[1] = 7; d[2] = 0x12; d[3] = 0x20; Arrays.fill(d, 4, 36, (byte) 0x55);
    for (int i = 0; i < 5; i++) if (cmd(8, d, 0, 120) != null) { nap(50); drain(); return true; }
    return false;
  }
  public void connect() throws IOException {
    io.baud(115200); boolean up = false;
    log.msg("Переводжу плату в режим прошивання…");
    for (int k = 0; k < 14 && !up; k++) {
      if (k == 4) log.msg("Не відповідає. Затисніть на платі BOOT, коротко натисніть EN (RST) і тримайте BOOT, доки не з'явиться «Чип».");
      resetBoot(k % 2 == 0 ? 50 : 550); drain(); up = sync();
    }
    if (!up) throw new IOException("Плата не перейшла в режим прошивання. Перевірте кабель (має передавати дані) або затисніть BOOT під час підключення.");
    long m = reg(0x40001000L);
    if (m == 0x00F01D83L) { chip = "ESP32"; chipId = 0; }
    else if (m == 0x000007C6L) { chip = "ESP32-S2"; chipId = 2; }
    else if (m == 0xFFF0C101L) throw new IOException("Це ESP8266 — його застосунок не прошиває.");
    else {
      byte[] r = ok("визначення чипа", 0x14, new byte[0], 0, 3000, 20); chipId = (int) u32(r, 8 + 12);
      chip = chipId == 5 ? "ESP32-C3" : chipId == 9 ? "ESP32-S3" : chipId == 13 ? "ESP32-C6" : null;
      if (chip == null) throw new IOException("Цей чип (код " + chipId + ") поки не підтримується.");
    }
    if (jtag && (chipId == 5 || chipId == 9)) { // інакше сторожовий таймер перезапустить чип посеред запису
      long b = 0x60008000L, wp = b + (chipId == 9 ? 0xB0 : 0xA8), w0 = b + (chipId == 9 ? 0x98 : 0x90), sp = b + (chipId == 9 ? 0xB8 : 0xB0), sc = b + (chipId == 9 ? 0xB4 : 0xAC);
      wreg(wp, 0x50D83AA1L); wreg(w0, 0); wreg(wp, 0); wreg(sp, 0x8F1D312AL); wreg(sc, reg(sc) | 0x80000000L); wreg(sp, 0);
    }
    ok("підключення пам'яті", 0x0D, new byte[8], 0, 3000, 0);
    long id = flashId(); int sz = (int) (id >> 16 & 255);
    flashMb = sz >= 0x14 && sz <= 0x19 ? 1 << (sz - 0x14) : sz == 0x20 ? 64 : 0;
    log.msg("Чип: " + chip + (flashMb > 0 ? ", пам'ять " + flashMb + " МБ" : ""));
    if (flashMb == 0) throw new IOException("Флеш-пам'ять не відповідає (код " + Long.toHexString(id) + "). Від'єднайте все від виводів плати й спробуйте ще раз.");
    ok("параметри пам'яті", 0x0B, le(0, (long) flashMb << 20, 0x10000, 0x1000, 0x100, 0xFFFF), 0, 3000, 0);
  }
  long flashId() throws IOException {
    long b = chipId == 0 ? 0x3FF42000L : chipId == 2 ? 0x3F402000L : chipId == 13 ? 0x60003000L : 0x60002000L; boolean o = chipId == 0;
    long usr = b + (o ? 0x1C : 0x18), usr2 = b + (o ? 0x24 : 0x20), miso = b + (o ? 0x2C : 0x28), w0 = b + (o ? 0x80 : 0x58);
    long s1 = reg(usr), s2 = reg(usr2);
    wreg(miso, 23); wreg(usr, 1L << 31 | 1L << 28); wreg(usr2, 7L << 28 | 0x9F); wreg(w0, 0); wreg(b, 1L << 18);
    for (int i = 0; i < 10 && (reg(b) & 1L << 18) != 0; i++) nap(5);
    long v = reg(w0) & 0xFFFFFF; wreg(usr, s1); wreg(usr2, s2); return v;
  }
  /** Пришвидшення. false — плата не відповіла на новій швидкості, треба підключитися знову. */
  public boolean fast(int baud) throws IOException {
    if (jtag) return true;
    if (cmd(0x0F, le(baud, 0), 0, 1000) == null) return false;
    io.baud(baud); nap(60); drain();
    for (int i = 0; i < 3; i++) { byte[] r = cmd(0x0A, le(0x40001000L), 0, 500); if (r != null && r[8] == 0) return true; drain(); }
    io.baud(115200); nap(60); drain(); return false;
  }

  /** Те саме, коли вже працює stub: йому треба вказати й попередню швидкість. */
  public void fast2(int baud) throws IOException {
    if (jtag) return; ok("зміна швидкості", 0x0F, le(baud, 115200), 0, 1000, 0); io.baud(baud); nap(60); drain(); reg(0x40001000L);
  }

  // ---------- запис ----------
  static String md5(byte[] b) throws IOException { try { StringBuilder s = new StringBuilder(); for (byte x : MessageDigest.getInstance("MD5").digest(b)) s.append(String.format("%02x", x & 255)); return s.toString(); } catch (java.security.NoSuchAlgorithmException e) { throw new IOException(e); } }
  /** Чип, для якого зібрано образ, або -1. */
  public static int imageChip(byte[] b) {
    int o = b.length > 0x1018 && (b[0] & 255) == 0xFF && (b[0x1000] & 255) == 0xE9 ? 0x1000 : 0;
    return b.length > o + 24 && (b[o] & 255) == 0xE9 ? (b[o + 12] & 255) | (b[o + 13] & 255) << 8 : -1;
  }
  public void write(byte[] raw, int off, String name) throws IOException {
    int ic = imageChip(raw);
    if (ic >= 0 && ic != chipId) throw new IOException("Файл «" + name + "» зібрано для іншого чипа, а підключено " + chip + ". Нічого не записано.");
    if ((off & 0xFFF) != 0) throw new IOException("Адреса має ділитися на 0x1000");
    byte[] d = Arrays.copyOf(raw, (raw.length + 3) & ~3); for (int i = raw.length; i < d.length; i++) d[i] = (byte) 0xFF;
    if ((long) off + d.length > (long) flashMb << 20) throw new IOException("«" + name + "» не вміщується: у плати лише " + flashMb + " МБ пам'яті.");
    Deflater df = new Deflater(9); df.setInput(d); df.finish(); ByteArrayOutputStream z = new ByteArrayOutputStream(); byte[] t = new byte[8192]; while (!df.finished()) z.write(t, 0, df.deflate(t)); df.end();
    byte[] c = z.toByteArray(); int nb = (c.length + BLK - 1) / BLK; long er = (d.length + BLK - 1L) / BLK * BLK;
    log.msg(name + ": " + d.length / 1024 + " КБ → 0x" + Integer.toHexString(off) + ". Стираю…"); log.progress(0, name);
    ok("стирання", 0x10, chipId == 0 ? le(er, nb, BLK, off) : le(er, nb, BLK, off, 0), 0, 15000 + (int) (d.length / 1048576.0 * 40000), 0);
    for (int i = 0; i < nb; i++) {
      byte[] b = Arrays.copyOfRange(c, i * BLK, Math.min(c.length, (i + 1) * BLK)), p = new byte[16 + b.length];
      System.arraycopy(le(b.length, i, 0, 0), 0, p, 0, 16); System.arraycopy(b, 0, p, 16, b.length);
      int x = 0xEF; for (byte q : b) x ^= q & 255;
      ok("запис блока " + (i + 1) + " з " + nb, 0x11, p, x, 20000, 0);
      if (i % 8 == 0 || i == nb - 1) log.progress((i + 1) * 100 / nb, name);
    }
    reg(0x40001000L); // дочекатись запису останнього блока
    byte[] r = ok("перевірка", 0x13, le(off, d.length, 0, 0), 0, 10000 + (int) (d.length / 1048576.0 * 8000), 32);
    String got = new String(r, 8, 32, "US-ASCII").toLowerCase();
    if (!got.equals(md5(d))) throw new IOException("Контрольна сума «" + name + "» не збіглася — запис пошкоджено, прошийте ще раз.");
    log.msg("✓ " + name + " записано й перевірено");
  }
  // ---------- читання (потрібен stub: ROM S3 читати флеш не вміє) ----------
  void ram(long addr, byte[] d) throws IOException {
    int bs = 0x800, n = (d.length + bs - 1) / bs; ok("підготовка пам'яті", 0x05, le(d.length, n, bs, addr), 0, 5000, 0);
    for (int i = 0; i < n; i++) { byte[] b = Arrays.copyOfRange(d, i * bs, Math.min(d.length, (i + 1) * bs)), p = new byte[16 + b.length]; System.arraycopy(le(b.length, i, 0, 0), 0, p, 0, 16); System.arraycopy(b, 0, p, 16, b.length); int x = 0xEF; for (byte q : b) x ^= q & 255; ok("завантаження програми читання", 0x07, p, x, 5000, 0); }
  }
  public void stub(byte[] text, long ta, byte[] data, long da, long entry) throws IOException {
    ram(ta, text); if (data.length > 0) ram(da, data); drainKeep(); cmdSend(0x06, le(0, entry));
    long end = System.currentTimeMillis() + 5000; while (true) { byte[] f = frame((int) Math.max(1, end - System.currentTimeMillis())); if (f == null) throw new IOException("Програма читання не запустилася. Від'єднайте кабель і спробуйте ще раз."); if (f.length == 4 && f[0] == 'O' && f[1] == 'H' && f[2] == 'A' && f[3] == 'I') break; }
    ok("підключення пам'яті", 0x0D, new byte[4], 0, 3000, 0); ok("параметри пам'яті", 0x0B, le(0, (long) flashMb << 20, 0x10000, 0x1000, 0x100, 0xFFFF), 0, 3000, 0);
  }
  void drainKeep() { frames.clear(); }
  void cmdSend(int op, byte[] d) throws IOException {
    ByteArrayOutputStream p = new ByteArrayOutputStream(); p.write(0); p.write(op); p.write(d.length); p.write(d.length >> 8); p.write(new byte[4], 0, 4); p.write(d, 0, d.length); slip(p.toByteArray());
  }
  void slip(byte[] b) throws IOException { ByteArrayOutputStream o = new ByteArrayOutputStream(); o.write(0xC0); for (byte x : b) { int c = x & 255; if (c == 0xC0) { o.write(0xDB); o.write(0xDC); } else if (c == 0xDB) { o.write(0xDB); o.write(0xDD); } else o.write(c); } o.write(0xC0); io.write(o.toByteArray()); }
  /** Уся флеш-пам'ять у файл; наприкінці звіряється MD5, порахований самим чипом. */
  public void readAll(java.io.File to) throws IOException {
    log.msg("Читаю " + flashMb + " МБ. Не від'єднуйте кабель…");
    try (java.io.OutputStream o = new java.io.BufferedOutputStream(new java.io.FileOutputStream(to))) { read(0, (long) flashMb << 20, o); }
    log.msg("✓ Копію прочитано й перевірено");
  }
  public void read(long off, long len, java.io.OutputStream o) throws IOException {
    long got = 0; MessageDigest md; try { md = MessageDigest.getInstance("MD5"); } catch (java.security.NoSuchAlgorithmException e) { throw new IOException(e); }
    ok("читання пам'яті", 0xD2, le(off, len, 0x1000, 64), 0, 5000, 0);
    while (got < len) { byte[] f = frame(8000); if (f == null) throw new IOException("Читання обірвалося на " + got * 100 / len + "%"); if (got + f.length > len || f.length != 0x1000 && got + f.length < len) throw new IOException("Плата надіслала пошкоджені дані"); o.write(f); md.update(f); got += f.length; slip(le(got)); if (got % 0x10000 == 0) log.progress((int) (got * 100 / len), "Копія прошивки"); }
    byte[] dg = frame(8000); if (dg == null || dg.length != 16 || !Arrays.equals(dg, md.digest())) throw new IOException("Контрольна сума прочитаного не збіглася, спробуйте ще раз.");
  }
  /** Додаткова пам'ять у модулі S3: ospi (8 МБ), qspi (2 МБ) або порожньо, якщо чип не каже. */
  public String psram() throws IOException { if (chipId != 9) return ""; int c = (int) (reg(0x60007044L + 16) >> 3 & 3); return c == 1 ? "ospi" : c == 2 ? "qspi" : ""; }
  public void reboot() throws IOException {
    if (jtag && (chipId == 5 || chipId == 9)) {
      long b = 0x60008000L, wp = b + (chipId == 9 ? 0xB0 : 0xA8), w0 = b + (chipId == 9 ? 0x98 : 0x90);
      try { if (chipId == 9) wreg(0x6000812CL, 0); wreg(wp, 0x50D83AA1L); wreg(w0 + 4, 2000); wreg(w0, 1L << 31 | 5L << 28 | 1 << 8 | 2); wreg(wp, 0); nap(500); } catch (IOException ignored) {} // USB зникає під час перезапуску
    } else { io.dtr(false); io.rts(true); nap(120); io.rts(false); }
  }
}
