// Перенесено з драйвера CHIRP (автори CHIRP, GPL-3.0); версія на Java © 2026 PavelRadar. GPL-3.0-or-later
package ua.ham.repeaters;

import com.hoho.android.usbserial.driver.UsbSerialPort;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * Quansheng UV-K1 (і UV-K5) — протокол програмування.
 * Перенесено з драйвера CHIRP chirp/drivers/uvk5.py (GPLv3), класи UVK5RadioBase / UVK1Radio.
 */
public class UvK1 {
  public static final int PROG_SIZE = 0x1D00;   // область, яку CHIRP записує (без калібрування)
  public static final int BLOCK = 0x80;
  public static final int CH_BASE = 0x0000, ATTR_BASE = 0x0D60, NAME_BASE = 0x0F50;
  public static final double[] TONES = {67.0, 69.3, 71.9, 74.4, 77.0, 79.7, 82.5, 85.4, 88.5, 91.5, 94.8, 97.4,
      100.0, 103.5, 107.2, 110.9, 114.8, 118.8, 123.0, 127.3, 131.8, 136.5, 141.3, 146.2, 151.4, 156.7, 159.8,
      162.2, 165.5, 167.9, 171.3, 173.8, 177.3, 179.9, 183.5, 186.2, 189.9, 192.8, 196.6, 199.5, 203.5, 206.5,
      210.7, 218.1, 225.7, 229.1, 233.6, 241.8, 250.3, 254.1};
  public static final int[] DCS = {23, 25, 26, 31, 32, 36, 43, 47, 51, 53, 54, 65, 71, 72, 73, 74, 114, 115, 116,
      122, 125, 131, 132, 134, 143, 145, 152, 155, 156, 162, 165, 172, 174, 205, 212, 223, 225, 226, 243, 244, 245,
      246, 251, 252, 255, 261, 263, 265, 266, 271, 274, 306, 311, 315, 325, 331, 332, 343, 346, 351, 356, 364, 365,
      371, 411, 412, 413, 423, 431, 432, 445, 446, 452, 454, 455, 462, 464, 465, 466, 503, 506, 516, 523, 526, 532,
      546, 565, 606, 612, 624, 627, 631, 632, 654, 662, 664, 703, 712, 723, 731, 732, 734, 743, 754};
  private static final int[] XOR = {22, 108, 20, 230, 46, 145, 13, 64, 33, 53, 213, 64, 19, 3, 233, 128};
  private static final byte[] MAGIC = {0x6a, 0x39, 0x57, 0x64};

  private final UsbSerialPort port;
  public UvK1(UsbSerialPort p) { port = p; }

  static byte[] xor(byte[] d) {
    byte[] r = new byte[d.length];
    for (int i = 0; i < d.length; i++) r[i] = (byte) (d[i] ^ XOR[i % 16]);
    return r;
  }

  static int crc16(byte[] d) {
    int crc = 0;
    for (byte b : d) {
      crc ^= (b & 0xff) << 8;
      for (int i = 0; i < 8; i++) { crc <<= 1; if ((crc & 0x10000) != 0) crc = (crc ^ 0x1021) & 0xffff; }
    }
    return crc & 0xffff;
  }

  private void send(byte[] data) throws IOException {
    int crc = crc16(data);
    byte[] d2 = new byte[data.length + 2];
    System.arraycopy(data, 0, d2, 0, data.length);
    d2[data.length] = (byte) crc; d2[data.length + 1] = (byte) (crc >> 8);
    ByteArrayOutputStream o = new ByteArrayOutputStream();
    o.write(0xab); o.write(0xcd); o.write(data.length); o.write(0);
    o.write(xor(d2));
    o.write(0xdc); o.write(0xba);
    port.write(o.toByteArray(), 2000);
  }

  // Читаємо великими блоками (не менше розміру USB-пакета), інакше Android губить байти.
  private final byte[] rbuf = new byte[4096]; private int rpos = 0, rlen = 0;
  private int readByte(long end) throws IOException {
    while (rpos >= rlen) {
      if (System.currentTimeMillis() > end) return -1;
      int r = port.read(rbuf, 200);
      if (r > 0) { rpos = 0; rlen = r; }
    }
    return rbuf[rpos++] & 0xff;
  }
  void drain() { rpos = rlen = 0; try { byte[] t = new byte[4096]; while (port.read(t, 50) > 0) {} } catch (Exception ignored) {} }
  private byte[] readExact(int n, int timeoutMs) throws IOException {
    byte[] out = new byte[n]; long end = System.currentTimeMillis() + timeoutMs;
    for (int i = 0; i < n; i++) { int c = readByte(end); if (c < 0) throw new IOException("Рація не відповідає (тайм-аут)"); out[i] = (byte) c; }
    return out;
  }

  final StringBuilder junk = new StringBuilder(); int junkN = 0;
  private byte[] receive() throws IOException {
    // шукаємо початок пакета AB CD, пропускаючи сміття/відлуння
    long end = System.currentTimeMillis() + rto; int prev = -1;
    while (true) {
      if (System.currentTimeMillis() > end) throw new IOException("Рація не відповідає (тайм-аут)");
      int c = readByte(end); if (c < 0) continue;
      if (prev == 0xab && c == 0xcd) break;
      if (prev >= 0 && junkN < 24) { junk.append(String.format("%02X ", prev)); junkN++; }
      prev = c;
    }
    byte[] h = readExact(2, 1500);
    if (h[1] != 0) throw new IOException("Неправильний заголовок відповіді");
    byte[] body = readExact(h[0] & 0xff, 1500);
    byte[] f = readExact(4, 1500);
    if ((f[2] & 0xff) != 0xdc || (f[3] & 0xff) != 0xba) throw new IOException("Неправильне завершення відповіді");
    return xor(body);
  }

  /** Повертає рядок версії прошивки. */
  public String hello() throws IOException {
    byte[] pkt = {0x14, 0x05, 0x04, 0x00, 0x6a, 0x39, 0x57, 0x64};
    IOException last = null;
    for (int t = 0; t < 4; t++) {
      try {
        drain();
        if (t == 2) { try { port.setRTS(false); port.setDTR(false); } catch (Exception ignored) {} }
        if (t == 3) { try { port.setRTS(true); port.setDTR(true); } catch (Exception ignored) {} }
        send(pkt);
        byte[] r = receive();
        if (r.length > 1 && r[0] == 0x18 && r[1] == 0x05)
          throw new IOException("Рація в режимі прошивки. Перезапустіть її у звичайному режимі.");
        StringBuilder s = new StringBuilder();
        for (int i = 4; i < r.length && i <= 24; i++) {
          int c = r[i] & 0xff; if (c < 32 || c > 126) break; s.append((char) c);
        }
        return s.toString();
      } catch (IOException e) { last = e; if (e.getMessage() != null && e.getMessage().contains("прошивки")) throw e; }
    }
    String m = last != null ? last.getMessage() : "Немає відповіді";
    if (junkN > 0) m += ". Від рації прийшли незрозумілі байти: " + junk.toString().trim() + " — можливо, інша швидкість або протокол.";
    else m += ". Від рації не прийшло жодного байта: щільно втисніть штекер у рацію (до клацання), рація має бути ввімкнена і не в меню.";
    throw new IOException(m);
  }

  byte[] rawRead(int offset, int len) throws IOException {
    byte[] cmd = {0x1b, 0x05, 0x08, 0x00, (byte) offset, (byte) (offset >> 8), (byte) len, 0, 0x6a, 0x39, 0x57, 0x64};
    send(cmd);
    byte[] r = receive();
    if (r.length < 8 + len) throw new IOException("Неповне читання пам'яті @" + Integer.toHexString(offset));
    byte[] d = new byte[len];
    System.arraycopy(r, 8, d, 0, len);
    return d;
  }

  void rawWrite(int offset, byte[] data) throws IOException {
    int n = data.length;
    byte[] cmd = new byte[12 + n];
    cmd[0] = 0x1d; cmd[1] = 0x05; cmd[2] = (byte) (n + 8); cmd[3] = 0;
    cmd[4] = (byte) offset; cmd[5] = (byte) (offset >> 8); cmd[6] = (byte) n; cmd[7] = 1;
    System.arraycopy(MAGIC, 0, cmd, 8, 4);
    System.arraycopy(data, 0, cmd, 12, n);
    send(cmd);
    byte[] r = receive();
    if (r.length < 6 || (r[0] & 0xff) != 0x1e || (r[4] & 0xff) != (offset & 0xff) || (r[5] & 0xff) != ((offset >> 8) & 0xff))
      throw new IOException("Рація не підтвердила запис @" + Integer.toHexString(offset));
  }

  // ---------- Розмітки пам'яті ----------
  // Застосунок працює з «класичним» образом 0x0000…0x1CFF на 200 каналів (CHIRP uvk5). F4HWN від 5.0 (і зроблені на її основі)
  // має іншу карту на 1024 канали (App/driver/eeprom_compat.c, App/settings.c), тож тут образ перекладається в обидва боки.
  /** 0 — класична, 1 — F4HWN на 1024 канали. */
  int layout = 0;
  /** Потужність у 3 бітах, зайнятість у біті 5 (F4HWN усіх версій). */
  boolean pow3 = false;
  static final int CAL_LEN = 0x190;            // саме калібрування: 0x1E00…0x1F8F
  int calBase() { return layout == 1 ? 0xB000 : 0x1E00; }
  static boolean blank(byte[] b) { for (byte x : b) if (x != -1) return false; return true; }

  /** Визначає розмітку за самою пам'яттю, а не за назвою прошивки. */
  void detect(String fw) throws IOException {
    String f = fw == null ? "" : fw.toLowerCase();
    byte[] cal = rawRead(0xB000, 0x80), hole = rawRead(0x8E80, 0x80);
    boolean big = !blank(cal) && blank(hole) && !java.util.Arrays.equals(cal, rawRead(0x1000, 0x80));
    layout = big ? 1 : 0;
    pow3 = big || f.contains("f4hwn") || f.contains("fusion");
    java.util.regex.Matcher m = java.util.regex.Pattern.compile("(\\d+)\\.\\d+").matcher(f);
    int maj = m.find() ? Integer.parseInt(m.group(1)) : 0;
    if (!big && (f.contains("fusion") || f.contains("f4hwn") && maj >= 5 && maj < 20))
      throw new IOException("Прошивка «" + fw + "» має розкладку пам'яті на 1024 канали, але рація відповіла незвично. Щоб нічого не зіпсувати, зупиняюсь. Вимкніть і ввімкніть рацію та спробуйте ще раз");
  }

  /** Адреса в F4HWN для байта класичного образу; -1 — такого там немає. */
  static int big(int o) {
    if (o < 0x0C80) return o;
    if (o < 0x0D60) return 0x9000 + o - 0x0C80;
    if (o >= 0x0E40 && o < 0x0E68) return 0xA028 + o - 0x0E40;
    if (o == 0x0E70) return 0xA135;                                   // канал виклику переїхав
    if (o > 0x0E70 && o < 0x0E80) return 0xA000 + o - 0x0E70;
    if (o >= 0x0E88 && o < 0x0E90) return 0xA020 + o - 0x0E88;
    if (o >= 0x0E90 && o < 0x0EE0) return 0xA0A8 + o - 0x0E90;
    if (o >= 0x0EE0 && o < 0x0F18) return 0xA0F8 + o - 0x0EE0;
    if (o >= 0x0F30 && o < 0x0F40) return 0xA138 + o - 0x0F30;
    if (o >= 0x0F40 && o < 0x0F48) return 0xA150 + o - 0x0F40;
    if (o >= NAME_BASE && o < NAME_BASE + 3200) return 0x4000 + o - NAME_BASE;
    return -1;
  }
  static boolean isAttr(int o) { return o >= ATTR_BASE && o < ATTR_BASE + 200; }
  static boolean isFlags(int o) { return o < 0x0C80 && (o & 15) == 12; }
  static int attrOld(int v) {                                          // F4HWN → класичний
    if (v == 0xFFFF || (v & 7) == 7) return 0x0F;
    int sl = v >> 8;
    return (v & 0x1F) == (v & 0x07) ? (v & 7) | slOld(sl) : (v & 7) | ((v >> 3 & 3) << 4) | slOld(sl);
  }
  static int slOld(int sl) { return sl == 1 ? 0x80 : sl == 2 ? 0x40 : sl == 25 ? 0xC0 : 0; }
  static int attrNew(int o, int cur) {
    if (attrOld(cur) == o) return cur;
    if ((o & 8) != 0 || (o & 7) == 7) return 0x0007;
    int sl = (o & 0xC0) == 0xC0 ? 25 : (o & 0x80) != 0 ? 1 : (o & 0x40) != 0 ? 2 : 0;
    if (sl == 0 && cur != 0xFFFF && (cur & 7) != 7 && slOld(cur >> 8) == 0) sl = cur >> 8;   // список 3…24 не чіпаємо
    return (o & 7) | ((o >> 4 & 3) << 3) | sl << 8;
  }
  static int flOld(int v) {
    if (v == 0xFF) return v;
    int p = v >> 2 & 7;
    return (v & 3) | (p == 7 ? 2 : p == 6 ? 1 : 0) << 2 | ((v & 0x20) != 0 ? 0x10 : 0);
  }
  static int flNew(int o, int cur) {
    if (o == 0xFF || flOld(cur) == o) return o == 0xFF ? 0xFF : cur;
    int p = o >> 2 & 3, cp = cur == 0xFF ? 1 : cur >> 2 & 7;
    int np = p >= 2 ? 7 : p == 1 ? 6 : cp >= 6 ? 1 : cp;
    return (o & 3) | np << 2 | ((o & 0x10) != 0 ? 0x20 : 0) | (cur == 0xFF ? 0 : cur & 0x40);
  }

  private final java.util.HashMap<Integer, byte[]> cache = new java.util.HashMap<>();
  private int at(int a) throws IOException {
    int k = a & ~0x7F; byte[] b = cache.get(k);
    if (b == null) { b = rawRead(k, 0x80); cache.put(k, b); }
    return b[a & 0x7F] & 0xff;
  }

  public byte[] readMem(int offset, int len) throws IOException {
    if (layout == 0) {
      byte[] d = rawRead(offset, len);
      if (pow3) for (int i = 0; i < len; i++) if (isFlags(offset + i)) d[i] = (byte) flOld(d[i] & 0xff);
      return d;
    }
    cache.clear(); byte[] d = new byte[len];
    for (int i = 0; i < len; i++) {
      int o = offset + i, a = big(o);
      if (isAttr(o)) { int x = 0x8000 + (o - ATTR_BASE) * 2; d[i] = (byte) attrOld(at(x) | at(x + 1) << 8); }
      else if (a < 0) d[i] = -1;
      else d[i] = (byte) (isFlags(o) ? flOld(at(a)) : at(a));
    }
    return d;
  }

  public void writeMem(int offset, byte[] data) throws IOException {
    if (layout == 0) {
      if (pow3) {
        boolean any = false; for (int i = 0; i < data.length; i++) any |= isFlags(offset + i);
        if (any) { byte[] cur = rawRead(offset, data.length); data = data.clone(); for (int i = 0; i < data.length; i++) if (isFlags(offset + i)) data[i] = (byte) flNew(data[i] & 0xff, cur[i] & 0xff); }
      }
      rawWrite(offset, data); return;
    }
    cache.clear(); java.util.TreeMap<Integer, Integer> w = new java.util.TreeMap<>();
    for (int i = 0; i < data.length; i++) {
      int o = offset + i, a = big(o), v = data[i] & 0xff;
      if (isAttr(o)) { int x = 0x8000 + (o - ATTR_BASE) * 2, cur = at(x) | at(x + 1) << 8, nv = attrNew(v, cur); w.put(x, nv & 0xff); w.put(x + 1, nv >> 8); }
      else if (a >= 0) {
        if (isFlags(o)) v = flNew(v, at(a));
        if (o == 0x0E70) { if (at(a) != v) { w.put(a, v); w.put(a + 1, 0); } continue; }
        w.put(a, v);
      }
    }
    // Рація пише групами по 8 байтів: беремо лише ті, де щось справді змінилося
    java.util.TreeMap<Integer, byte[]> cells = new java.util.TreeMap<>();
    for (java.util.Map.Entry<Integer, Integer> e : w.entrySet()) {
      int a = e.getKey(); if (at(a) == e.getValue()) continue;
      byte[] c = cells.get(a & ~7);
      if (c == null) { c = new byte[8]; for (int k = 0; k < 8; k++) c[k] = (byte) at((a & ~7) + k); cells.put(a & ~7, c); }
      c[a & 7] = (byte) (int) e.getValue();
    }
    Integer st = null; ByteArrayOutputStream run = new ByteArrayOutputStream();
    for (java.util.Map.Entry<Integer, byte[]> e : cells.entrySet()) {
      if (st != null && (e.getKey() != st + run.size() || run.size() >= BLOCK)) { rawWrite(st, run.toByteArray()); run.reset(); st = null; }
      if (st == null) st = e.getKey();
      run.write(e.getValue());
    }
    if (st != null) rawWrite(st, run.toByteArray());
  }

  /**
   * Копії, зроблені до версії 7.4 з F4HWN на 1024 канали, містять «сирий» початок її пам'яті: атрибутів і назв там немає.
   * Повертає образ у класичному вигляді (назви відновити неможливо) або той самий масив, якщо копія звичайна.
   */
  static byte[] fixOld(byte[] img) {
    int ch = 0, at = 0;
    for (int n = 0; n < 200; n++) if ((img[n * 16] & 0xff) != 0xff) { ch++; int a = img[ATTR_BASE + n] & 0xff; if (a == 0xff || (a & 8) != 0) at++; }
    if (ch < 1 || at < ch) return img;
    byte[] r = img.clone();
    for (int i = 0x0C80; i < r.length; i++) r[i] = -1;
    for (int n = 0; n < 200; n++) {
      int a = n * 16; if ((r[a] & 0xff) == 0xff) { r[ATTR_BASE + n] = 0x0f; continue; }
      long f = 0; for (int k = 3; k >= 0; k--) f = f << 8 | (r[a + k] & 0xff);
      r[a + 12] = (byte) flOld(r[a + 12] & 0xff); r[ATTR_BASE + n] = (byte) band(f / 100000.0);
    }
    return r;
  }

  // ---------- Калібрування ----------
  byte[] readCal() throws IOException {
    byte[] o = new byte[0x200];
    for (int i = 0; i < o.length; i += 0x80) System.arraycopy(rawRead(calBase() + i, 0x80), 0, o, i, 0x80);
    return o;
  }
  /** null — схоже на справжнє калібрування, інакше причина. */
  static String badCal(byte[] c) {
    if (c.length < CAL_LEN) return "замало даних";
    java.util.HashSet<Byte> u = new java.util.HashSet<>(); int ff = 0;
    for (int i = 0; i < CAL_LEN; i++) { u.add(c[i]); if (c[i] == -1) ff++; }
    if (u.size() < 12 || ff > CAL_LEN * 3 / 4) return "область порожня або однакова";
    int[] b = new int[6]; for (int i = 0; i < 6; i++) b[i] = (c[0x140 + 2 * i] & 0xff) | (c[0x141 + 2 * i] & 0xff) << 8;
    for (int i = 0; i < 5; i++) if (b[i] < 100 || b[i] > 6000) return "значення акумулятора незвичні (" + java.util.Arrays.toString(b) + ")";
    return null;
  }
  void writeCal(byte[] c) throws IOException {
    for (int i = 0; i < CAL_LEN; i += 0x40) {
      int n = Math.min(0x40, CAL_LEN - i); byte[] b = new byte[n]; System.arraycopy(c, i, b, 0, n);
      if (!java.util.Arrays.equals(b, rawRead(calBase() + i, n))) rawWrite(calBase() + i, b);
    }
    byte[] v = readCal();
    for (int i = 0; i < CAL_LEN; i++) if (v[i] != c[i]) throw new IOException("Після запису калібрування не збіглося @" + Integer.toHexString(i) + ". Повторіть запис із тієї ж копії");
  }
  /** Напруга акумулятора у «сирих» одиницях АЦП: [напруга, струм] або null. */
  int[] battery() {
    try { byte[] r = cmd(0x0529, new byte[0], 1500); return r.length >= 8 ? new int[]{(r[4] & 0xff) | (r[5] & 0xff) << 8, (r[6] & 0xff) | (r[7] & 0xff) << 8} : null; } catch (IOException e) { return null; }
  }

  /** Рівень сигналу (команда 0x0527, як у k5prog/uvtools): [rssi, шум, глітч]. */
  public int[] rssi() throws IOException {
    send(new byte[]{0x27, 0x05, 0x00, 0x00});
    byte[] r = receive();
    if (r.length < 8 || (r[0] & 0xff) != 0x28 || (r[1] & 0xff) != 0x05) throw new IOException("Рація не повідомляє рівень сигналу");
    return new int[]{((r[4] & 0xff) | (r[5] & 0xff) << 8) & 0x1ff, r[6] & 0x7f, r[7] & 0xff};
  }
  int rto = 1500;
  /** Довільна команда (заголовок ID/розмір LE + дані); чекає відповідь з ID+1. */
  public byte[] cmd(int id, byte[] data, int timeoutMs) throws IOException {
    byte[] c = new byte[4 + data.length];
    c[0] = (byte) id; c[1] = (byte) (id >> 8); c[2] = (byte) data.length; c[3] = (byte) (data.length >> 8);
    System.arraycopy(data, 0, c, 4, data.length);
    drain(); send(c);
    rto = timeoutMs;
    try {
      long end = System.currentTimeMillis() + timeoutMs;
      while (true) {
        byte[] r = receive();
        if (r.length >= 4 && ((r[0] & 0xff) | (r[1] & 0xff) << 8) == id + 1) return r;
        if (System.currentTimeMillis() > end) throw new IOException("Немає відповіді на команду 0x" + Integer.toHexString(id));
      }
    } finally { rto = 1500; }
  }
  public void reset() throws IOException { send(new byte[]{(byte) 0xdd, 0x05, 0x00, 0x00}); }

  /** Діапазон за BANDS_NOLIMITS з CHIRP. */
  static int band(double mhz) {
    if (mhz < 76) return 0; if (mhz < 137) return 1; if (mhz < 174) return 2;
    if (mhz < 350) return 3; if (mhz < 400) return 4; if (mhz < 470) return 5; return 6;
  }

  static int toneIndex(double t) {
    for (int i = 0; i < TONES.length; i++) if (Math.abs(TONES[i] - t) < 0.05) return i;
    return -1;
  }

  /**
   * Записує канал у образ пам'яті (як set_memory у CHIRP).
   * @param n номер каналу з 0 (0..199)
   * @param narrow true — вузька смуга (NFM)
   * @param power 0 низька, 1 середня, 2 висока
   */
  static void setChannel(byte[] img, int n, String name, double rxMhz, double offMhz, String tone, boolean narrow, int power, boolean scan) {
    setChannel(img, n, name, rxMhz, offMhz, tone, narrow, false, power, scan, false);
  }

  /** Очищає канал так само, як CHIRP (порожня пам'ять). */
  static void clearChannel(byte[] img, int n) {
    for (int i = 0; i < 16; i++) { img[CH_BASE + n * 16 + i] = (byte) 0xff; img[NAME_BASE + n * 16 + i] = (byte) 0xff; }
    img[ATTR_BASE + n] = 0x0f;   // scanlist1=0, scanlist2=0, compander=0, is_free=1, band=7
  }

  static void setChannel(byte[] img, int n, String name, double rxMhz, double offMhz, String tone, boolean narrow, boolean am, int power, boolean scan, boolean scan2) {
    int a = CH_BASE + n * 16;
    boolean wasEmpty = (img[a] & 0xff) == 0xff;
    byte[] keep = new byte[6];
    int[] masks = {0b11001100, 0b11101100, 0b11100000, 0b11111000, 0b11110001, 0b11110000};
    for (int i = 0; i < 6; i++) keep[i] = wasEmpty ? 0 : (byte) (img[a + 10 + i] & masks[i]);
    for (int i = 0; i < 16; i++) img[a + i] = 0;
    for (int i = 0; i < 6; i++) img[a + 10 + i] = keep[i];

    long f = Math.round(rxMhz * 100000.0);          // одиниці 10 Гц
    long o = Math.round(Math.abs(offMhz) * 100000.0);
    putU32(img, a, f);
    putU32(img, a + 4, offMhz == 0 ? 0 : o);
    // Тон лише на передачу. Прапорці як у CHIRP: 1 = CTCSS, 2 = DCS нормальний, 3 = DCS інвертований
    int flag = 0, code = 0;
    String t = tone == null ? "" : tone.trim().toUpperCase();
    if (t.matches("D\\d{3}[NI]?")) {
      int c = Integer.parseInt(t.substring(1, 4));
      for (int i = 0; i < DCS.length; i++) if (DCS[i] == c) { flag = t.endsWith("I") ? 3 : 2; code = i; }
      if (flag == 0) throw new IllegalArgumentException("Невідомий код DCS " + t);
    } else if (!t.isEmpty()) {
      int ti = toneIndex(Double.parseDouble(t));
      if (ti < 0) throw new IllegalArgumentException("Нестандартний субтон CTCSS " + t);
      flag = 1; code = ti;
    }
    img[a + 8] = 0;
    img[a + 9] = (byte) code;
    img[a + 10] = (byte) (flag << 4);
    int shift = offMhz < 0 ? 0b10 : offMhz > 0 ? 0b01 : 0;
    img[a + 11] = (byte) ((img[a + 11] & ~0x13) | (am ? 0x10 : 0) | shift);                    // enable_am=0, shift
    img[a + 12] = (byte) ((img[a + 12] & ~0x0e) | ((power & 3) << 2) | (narrow ? 0x02 : 0));
    img[a + 14] = 4;                                                          // крок 12.5 кГц (індекс 4)

    // атрибути каналу: scanlist1, compander=0, is_free=0, band
    img[ATTR_BASE + n] = (byte) ((scan ? 0x80 : 0) | (scan2 ? 0x40 : 0) | band(rxMhz));

    // назва: 10 символів latin-1, доповнена пробілами, + 6 нулів
    byte[] nm = encName(name, nameMode);
    int na = NAME_BASE + n * 16;
    for (int i = 0; i < 16; i++) img[na + i] = i < 10 ? (i < nm.length ? nm[i] : (byte) ' ') : 0;
  }

  /** Код тону: [прапорець, індекс] (1 CTCSS, 2 DCS N, 3 DCS I). */
  static int[] toneCode(String tone) {
    String t = tone == null ? "" : tone.trim().toUpperCase();
    if (t.isEmpty()) return new int[]{0, 0};
    if (t.matches("D\\d{3}[NI]?")) {
      int c = Integer.parseInt(t.substring(1, 4));
      for (int i = 0; i < DCS.length; i++) if (DCS[i] == c) return new int[]{t.endsWith("I") ? 3 : 2, i};
      throw new IllegalArgumentException("Невідомий код DCS " + t);
    }
    int ti = toneIndex(Double.parseDouble(t));
    if (ti < 0) throw new IllegalArgumentException("Нестандартний субтон CTCSS " + t);
    return new int[]{1, ti};
  }
  static String toneName(int flag, int code) {
    if (flag == 1 && code < TONES.length) return String.valueOf(TONES[code]);
    if ((flag == 2 || flag == 3) && code < DCS.length) return String.format(java.util.Locale.US, "D%03d%s", DCS[code], flag == 3 ? "I" : "N");
    return "";
  }
  /** Додаткові поля каналу, як у CPS (розмітка CHIRP uvk5). Змінює лише ті, що передані. */
  static void setExtras(byte[] img, int n, org.json.JSONObject c) {
    int a = CH_BASE + n * 16;
    if (c.has("rxtone")) { int[] t = toneCode(c.optString("rxtone")); img[a + 8] = (byte) t[1]; img[a + 10] = (byte) ((img[a + 10] & 0xf0) | t[0]); }
    if (c.has("bclo")) img[a + 12] = (byte) ((img[a + 12] & ~0x10) | (c.optBoolean("bclo") ? 0x10 : 0));
    if (c.has("rev")) img[a + 12] = (byte) ((img[a + 12] & ~0x01) | (c.optBoolean("rev") ? 0x01 : 0));
    if (c.has("pttid")) img[a + 13] = (byte) ((img[a + 13] & ~0x06) | ((c.optInt("pttid") & 3) << 1));
    if (c.has("dtmfdec")) img[a + 13] = (byte) ((img[a + 13] & ~0x01) | (c.optBoolean("dtmfdec") ? 1 : 0));
    if (c.has("scr")) { int v = c.optInt("scr"); if (v >= 0 && v <= 10) img[a + 15] = (byte) v; }
    if (c.has("step")) { int v = c.optInt("step"); if (v >= 0 && v <= 7) img[a + 14] = (byte) v; }
  }

  /** Заборона передачі, як duplex "off" у CHIRP: зсув мінус на всю частоту (TX = 0 МГц). */
  // ---------- Українські назви каналів ----------
  /** 0 — прошивка без кирилиці, пишемо латиницею; 1 — українська Каріна для K1/K5 V3 і F4HWN; 2 — українська Каріна для K5. */
  static volatile int nameMode = 0;
  static final String UA_ALL = "АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯабвгґдеєжзиіїйклмнопрстуфхцчшщьюя", UA_SAME = "АВЕІКМНОРСТХаеіорсух", UA_LAT = "ABEIKMHOPCTXaeiopcyx", UA_OWN;
  static final String[] UA_TR = "a b v h g d e ie zh z y i i i k l m n o p r s t u f kh ts ch sh shch - iu ia".split(" ");
  static { StringBuilder b = new StringBuilder(); for (char c : UA_ALL.toCharArray()) if (UA_SAME.indexOf(c) < 0) b.append(c); UA_OWN = b.toString(); }
  static String translit(String s) {
    StringBuilder b = new StringBuilder();
    for (char c : s.toCharArray()) {
      int i = UA_ALL.indexOf(c); if (i < 0) { b.append(c >= ' ' && c <= '~' ? c : c == '’' || c == 'ʼ' ? '\'' : '?'); continue; }
      String t = UA_TR[i % 33]; if (t.equals("-")) continue;
      b.append(i < 33 ? Character.toUpperCase(t.charAt(0)) + t.substring(1) : t);
    }
    return b.toString();
  }
  static byte[] encName(String s, int mode) {
    if (mode == 0) return translit(s).getBytes(StandardCharsets.ISO_8859_1);
    byte[] o = new byte[s.length()];
    for (int i = 0; i < o.length; i++) {
      char c = s.charAt(i); int w = UA_OWN.indexOf(c), l = UA_SAME.indexOf(c);
      o[i] = (byte) (w >= 0 ? (mode == 2 ? 0x80 : 0xC0) + w : l >= 0 ? UA_LAT.charAt(l) : c >= ' ' && c <= '~' ? c : c == '’' || c == 'ʼ' ? '\'' : '?');
    }
    return o;
  }
  /** Літери, однакові на вигляд, прошивка зберігає латинськими. У слові, де є суто українська літера, повертаємо українські. */
  static String decName(byte[] img, int at) {
    char[] o = new char[10]; int n = 0; boolean[] own = new boolean[10];
    for (; n < 10; n++) {
      int c = img[at + n] & 0xff; if (c == 0 || c == 0xff) break;
      int w = c >= 0xC0 ? c - 0xC0 : c >= 0x80 ? c - 0x80 : -1; own[n] = w >= 0 && w < UA_OWN.length();
      o[n] = own[n] ? UA_OWN.charAt(w) : (char) c;
    }
    for (int i = 0; i < n; ) {
      int e = i; boolean ua = false, lat = false;
      while (e < n && Character.isLetter(o[e])) { ua |= own[e]; lat |= !own[e] && UA_LAT.indexOf(o[e]) < 0; e++; }
      if (ua && !lat) for (int k = i; k < e; k++) if (!own[k]) o[k] = UA_SAME.charAt(UA_LAT.indexOf(o[k]));
      i = Math.max(e, i + 1);
    }
    return new String(o, 0, n).trim();
  }
  static void setTxOff(byte[] img, int n) {
    int a = CH_BASE + n * 16;
    img[a + 4] = img[a]; img[a + 5] = img[a + 1]; img[a + 6] = img[a + 2]; img[a + 7] = img[a + 3];
    img[a + 11] = (byte) ((img[a + 11] & ~0x03) | 0b10);
  }

  static void putU32(byte[] b, int a, long v) {
    b[a] = (byte) v; b[a + 1] = (byte) (v >> 8); b[a + 2] = (byte) (v >> 16); b[a + 3] = (byte) (v >> 24);
  }
}
