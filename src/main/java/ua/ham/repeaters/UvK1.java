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

  public byte[] readMem(int offset, int len) throws IOException {
    byte[] cmd = {0x1b, 0x05, 0x08, 0x00, (byte) offset, (byte) (offset >> 8), (byte) len, 0, 0x6a, 0x39, 0x57, 0x64};
    send(cmd);
    byte[] r = receive();
    if (r.length < 8 + len) throw new IOException("Неповне читання пам'яті @" + Integer.toHexString(offset));
    byte[] d = new byte[len];
    System.arraycopy(r, 8, d, 0, len);
    return d;
  }

  public void writeMem(int offset, byte[] data) throws IOException {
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
    byte[] nm = name.replaceAll("[^ -~]", "?").getBytes(StandardCharsets.ISO_8859_1);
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
  static void setTxOff(byte[] img, int n) {
    int a = CH_BASE + n * 16;
    img[a + 4] = img[a]; img[a + 5] = img[a + 1]; img[a + 6] = img[a + 2]; img[a + 7] = img[a + 3];
    img[a + 11] = (byte) ((img[a + 11] & ~0x03) | 0b10);
  }

  static void putU32(byte[] b, int a, long v) {
    b[a] = (byte) v; b[a + 1] = (byte) (v >> 8); b[a + 2] = (byte) (v >> 16); b[a + 3] = (byte) (v >> 24);
  }
}
