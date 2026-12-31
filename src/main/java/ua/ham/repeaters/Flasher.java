// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import com.hoho.android.usbserial.driver.UsbSerialPort;
import java.io.IOException;

/** Прошивка через завантажувач UV-K1 / UV-K5 V3 (рація ввімкнена з натиснутим PTT). */
public class Flasher {
  public interface Progress { void on(String m); }
  private static final int[] X = {0x16, 0x6c, 0x14, 0xe6, 0x2e, 0x91, 0x0d, 0x40, 0x21, 0x35, 0xd5, 0x40, 0x13, 0x03, 0xe9, 0x80};
  public static final int MAX = 120 * 1024;
  private final UsbSerialPort port;
  private final byte[] in = new byte[8192]; private int n = 0;
  private final byte[] rb = new byte[4096];
  public Flasher(UsbSerialPort p) { port = p; }
  /** true — завантажувач UV-K10 / K10 Pro (ID 0x02C0…, CRC-16/0x8408), за f0c/uv-k10-pro-flasher. */
  public boolean k10 = false;
  /** Завантажувач знову шле сигнали — рація перезапустилась посеред запису. */
  public static class Restart extends IOException { Restart() { super("Рація перезапустилась під час запису"); } }
  static int crc8408(byte[] d, int off, int len) {
    int c = 0xffff;
    for (int i = 0; i < len; i++) { c ^= d[off + i] & 0xff; for (int k = 0; k < 8; k++) c = (c & 1) != 0 ? (c >>> 1) ^ 0x8408 : c >>> 1; }
    return ~c & 0xffff;
  }

  static int crc(byte[] d, int off, int len) {
    int c = 0;
    for (int i = 0; i < len; i++) { c ^= (d[off + i] & 0xff) << 8; for (int k = 0; k < 8; k++) c = ((c & 0x8000) != 0 ? (c << 1) ^ 0x1021 : c << 1) & 0xffff; }
    return c;
  }
  private void send(byte[] msg) throws IOException {
    int ln = msg.length + (msg.length % 2);
    byte[] p = new byte[8 + ln];
    p[0] = (byte) 0xab; p[1] = (byte) 0xcd; p[2] = (byte) ln; p[3] = (byte) (ln >> 8);
    System.arraycopy(msg, 0, p, 4, msg.length);
    int c = k10 ? crc8408(p, 4, ln) : crc(p, 4, ln); p[4 + ln] = (byte) c; p[5 + ln] = (byte) (c >> 8);
    for (int i = 0; i < ln + 2; i++) p[4 + i] ^= X[i % 16];
    p[6 + ln] = (byte) 0xdc; p[7 + ln] = (byte) 0xba;
    port.write(p, 3000);
  }
  private void fill(int ms) throws IOException {
    int r = port.read(rb, ms);
    if (r > 0) { if (n + r > in.length) n = 0; System.arraycopy(rb, 0, in, n, r); n += r; }
  }
  /** Повертає тіло пакета (після дешифрування) або null. */
  private byte[] recv() {
    while (true) {
      int i = 0; while (i + 1 < n && !((in[i] & 0xff) == 0xab && (in[i + 1] & 0xff) == 0xcd)) i++;
      if (i > 0) { System.arraycopy(in, i, in, 0, n - i); n -= i; }
      if (n < 8) return null;
      int ln = (in[2] & 0xff) | (in[3] & 0xff) << 8, end = 4 + ln + 2;
      if (ln > 1024) { System.arraycopy(in, 2, in, 0, n - 2); n -= 2; continue; }
      if (n < end + 2) return null;
      if ((in[end] & 0xff) != 0xdc || (in[end + 1] & 0xff) != 0xba) { System.arraycopy(in, 2, in, 0, n - 2); n -= 2; continue; }
      byte[] b = new byte[ln + 2]; System.arraycopy(in, 4, b, 0, ln + 2);
      for (int k = 0; k < b.length; k++) b[k] ^= X[k % 16];
      System.arraycopy(in, end + 2, in, 0, n - end - 2); n -= end + 2;
      return b;
    }
  }
  private static int u16(byte[] b, int o) { return (b[o] & 0xff) | (b[o + 1] & 0xff) << 8; }

  /** Чекає сигналів завантажувача, повертає його версію. */
  public String waitBootloader(int seconds) throws IOException {
    long end = System.currentTimeMillis() + seconds * 1000L, last = 0; int acc = 0;
    while (System.currentTimeMillis() < end) {
      fill(100);
      byte[] m;
      while ((m = recv()) != null) {
        boolean isK10 = m.length >= 36 && u16(m, 0) == 0x02C0;
        if (!isK10 && (m.length < 4 || u16(m, 0) != 0x0518)) continue;
        k10 = isK10;
        long now = System.currentTimeMillis();
        if (last != 0 && now - last <= 1000) { if (++acc >= 3) {
          StringBuilder s = new StringBuilder();
          for (int i = 20; i < Math.min(m.length, 36); i++) { int c = m[i] & 0xff; if (c == 0) break; s.append((char) c); }
          return s.toString(); } } else acc = 0;
        last = now;
      }
    }
    throw new IOException("Рація не в режимі прошивки. Вимкніть її, затисніть PTT і ввімкніть (екран залишиться темним, світиться ліхтарик), тоді повторіть.");
  }

  /** Класичний завантажувач UV-K5 / K5(8) / K6 (версії 2.x–5.x), за k5prog. Максимум 0xF000. */
  public void flashClassic(byte[] fw, Progress pr) throws IOException {
    byte[] hs = new byte[20]; hs[0] = 0x30; hs[1] = 0x05; hs[2] = 0x10;
    byte[] v = "*.01.23".getBytes("US-ASCII"); System.arraycopy(v, 0, hs, 4, v.length);
    send(hs);
    long stop = System.currentTimeMillis() + 500; while (System.currentTimeMillis() < stop) { fill(50); while (recv() != null) {} }
    int len = fw.length, maxBlk = (len & 0xff) != 0 ? (len & 0xff00) + 0x100 : (len & 0xff00), retry = 0;
    for (int off = 0; off < len; ) {
      int l = Math.min(0x100, len - off);
      byte[] m = new byte[0x110];
      m[0] = 0x19; m[1] = 0x05; m[2] = 0x0c; m[3] = 0x01; m[4] = (byte) 0x8a; m[5] = (byte) 0x8d; m[6] = (byte) 0x9f; m[7] = 0x1d;
      m[8] = (byte) (off >> 8); m[9] = (byte) off; m[10] = (byte) (maxBlk >> 8); m[11] = 0; m[12] = (byte) l; m[13] = (byte) (l >> 8);
      System.arraycopy(fw, off, m, 16, l);
      send(m);
      boolean ok = false; long end = System.currentTimeMillis() + 3000;
      while (!ok && System.currentTimeMillis() < end) {
        fill(30); byte[] r;
        while ((r = recv()) != null) { if (r.length >= 10 && (r[0] & 0xff) == 0x1a && r[8] == m[8] && r[9] == m[9]) { ok = true; break; } }
      }
      if (ok) { off += 0x100; retry = 0; int pc = Math.min(100, off * 100 / len); if ((off / 0x100) % 8 == 0 || off >= len) pr.on("Прошивка… " + pc + "%"); }
      else if (++retry > 3) throw new IOException("Збій на адресі 0x" + Integer.toHexString(off) + ". Не вимикайте рацію: її можна знову ввести в режим прошивки і повторити.");
    }
  }

  public void flash(byte[] fw, String ver, Progress pr) throws IOException {
    int idHello = k10 ? 0x02D8 : 0x0530, idPage = k10 ? 0x02C1 : 0x0519, idAck = k10 ? 0x02C2 : 0x051A, idBeacon = k10 ? 0x02C0 : 0x0518;
    byte[] hs = new byte[8]; hs[0] = (byte) idHello; hs[1] = (byte) (idHello >> 8); hs[2] = 4;
    byte[] v = ver.getBytes("US-ASCII"); for (int i = 0; i < 4 && i < v.length; i++) hs[4 + i] = v[i];
    if (k10) { // як в оригінальному флешері: привітання у відповідь на кожен із 3 сигналів
      int sent = 0; long hd = System.currentTimeMillis() + 8000;
      while (sent < 3) {
        if (System.currentTimeMillis() > hd) throw new IOException("K10: рукостискання не вдалося (тайм-аут). Нічого не записано.");
        fill(50); byte[] r;
        while (sent < 3 && (r = recv()) != null) if (r.length >= 4 && u16(r, 0) == idBeacon) { send(hs); sent++; }
      }
    } else for (int t = 0; t < 3; t++) { send(hs); fill(60); }
    long stop = System.currentTimeMillis() + 300; while (System.currentTimeMillis() < stop) { fill(50); while (recv() != null) {} }
    int pages = (fw.length + 255) / 256, ts = (int) System.currentTimeMillis(), retry = 0;
    for (int idx = 0; idx < pages; ) {
      byte[] m = new byte[272];
      m[0] = (byte) idPage; m[1] = (byte) (idPage >> 8); m[2] = (byte) 268; m[3] = (byte) (268 >> 8);
      m[4] = (byte) ts; m[5] = (byte) (ts >> 8); m[6] = (byte) (ts >> 16); m[7] = (byte) (ts >> 24);
      m[8] = (byte) idx; m[9] = (byte) (idx >> 8); m[10] = (byte) pages; m[11] = (byte) (pages >> 8);
      System.arraycopy(fw, idx * 256, m, 16, Math.min(256, fw.length - idx * 256));
      send(m);
      boolean ok = false, err = false; long end = System.currentTimeMillis() + (retry == 0 ? 4000 : 8000);
      while (!ok && !err && System.currentTimeMillis() < end) {
        fill(30); byte[] r;
        while ((r = recv()) != null) {
          if (idx > 0 && r.length >= 4 && u16(r, 0) == idBeacon) throw new Restart();
          if (r.length < 12 || u16(r, 0) != idAck) continue;
          if (u16(r, 8) != idx) continue;
          if (u16(r, 10) != 0) err = true; else ok = true;
          break;
        }
      }
      if (ok) { idx++; retry = 0; if (idx % 8 == 0 || idx == pages) pr.on("Прошивка… " + (idx * 100 / pages) + "% (" + idx + "/" + pages + ")"); }
      else if (++retry <= 12) { pr.on("Сторінка " + idx + ": " + (err ? "рація просить повторити" : "немає підтвердження") + " — повтор " + retry + "/12"); if (!err) { long q = System.currentTimeMillis() + 400; while (System.currentTimeMillis() < q) { fill(50); while (recv() != null) {} } } }
      else throw new IOException("Збій на сторінці " + idx + ". Не вимикайте рацію: її можна знову ввести в режим прошивки і повторити.");
    }
  }
}
