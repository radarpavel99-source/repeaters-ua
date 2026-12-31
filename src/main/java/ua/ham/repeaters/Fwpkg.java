// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import java.io.IOException;
import java.util.zip.CRC32;

/**
 * Пакети F4HWN v7 і мультизавантаження (за armel/uv-k1-k5v3-firmware-custom:
 * cmake/pack_fw_assets.py, App/app/uart.c 0x072x / 0x075x, App/driver/mb_flash.h).
 */
public class Fwpkg {
  static final int TS0 = 0x6a, TS1 = 0x39, TS2 = 0x57, TS3 = 0x64; // той самий «час», що в hello (0x0514)
  static final int CHUNK = 128;
  static final String[] ERR = {"OK", "немає заголовка", "нова версія заголовка", "не завершено", "розмір", "CRC не збігається",
      "помилка флеш-пам'яті", "немає такого слота", "відмовлено (авторизація)", "RAM", "захищена область", "невідповідність збірки"};

  static long u32(byte[] b, int o) { return (b[o] & 0xffL) | (b[o + 1] & 0xffL) << 8 | (b[o + 2] & 0xffL) << 16 | (b[o + 3] & 0xffL) << 24; }
  static void p32(byte[] b, int o, long v) { for (int i = 0; i < 4; i++) b[o + i] = (byte) (v >> (8 * i)); }
  static String cstr(byte[] b, int o, int n) { StringBuilder s = new StringBuilder(); for (int i = o; i < o + n && i < b.length && b[i] != 0; i++) { int c = b[i] & 0xff; if (c >= 32 && c < 127) s.append((char) c); } return s.toString(); }
  static long crc(byte[] d, int o, int n) { CRC32 c = new CRC32(); c.update(d, o, n); return c.getValue(); }

  /** [програма, пакет шрифтів] або null, якщо це не пакет FWAT. */
  public static byte[][] split(byte[] f) {
    if (f.length < 64) return null;
    int t = f.length - 16;
    if (u32(f, t) != 0x54415746L) return null;
    long img = u32(f, t + 4), pk = u32(f, t + 8);
    if (img + pk != t || img <= 0 || pk < 32) return null;
    if (crc(f, 0, t) != u32(f, t + 12)) return null;
    byte[] a = new byte[(int) img], b = new byte[(int) pk];
    System.arraycopy(f, 0, a, 0, a.length); System.arraycopy(f, a.length, b, 0, b.length);
    return new byte[][]{a, b};
  }

  static void ok(byte[] r, String what) throws IOException {
    int st = r.length > 5 ? r[5] & 0xff : 255;
    if (st != 0) throw new IOException(what + ": " + (st < ERR.length ? ERR[st] : "код " + st) + ". Ця функція є лише в F4HWN v7 (Fusion / Service) з мультизавантаженням.");
  }
  static byte[] slotTs(int slot) { return new byte[]{(byte) slot, 0, (byte) TS0, (byte) TS1, (byte) TS2, (byte) TS3}; }
  static byte[] wr(int slot, int off, byte[] d, int o, int n) {
    byte[] c = new byte[12 + n];
    c[0] = (byte) slot; p32(c, 2, off); c[6] = (byte) n; c[7] = (byte) (n >> 8);
    c[8] = (byte) TS0; c[9] = (byte) TS1; c[10] = (byte) TS2; c[11] = (byte) TS3;
    System.arraycopy(d, o, c, 12, n); return c;
  }

  public static void writeAssets(UvK1 r, int slot, byte[] pack, Flasher.Progress pr) throws IOException {
    pr.on("Стираю зону шрифтів…");
    ok(r.cmd(0x0752, slotTs(slot), 8000), "Стирання шрифтів");
    for (int o = 0; o < pack.length; o += CHUNK) {
      int n = Math.min(CHUNK, pack.length - o);
      ok(r.cmd(0x0754, wr(slot, o, pack, o, n), 2000), "Запис шрифтів @" + o);
      if ((o / CHUNK) % 16 == 0) pr.on("Шрифти й меню: " + (o * 100 / pack.length) + "%");
    }
    ok(r.cmd(0x0756, new byte[]{(byte) slot}, 4000), "Перевірка шрифтів");
    pr.on("Шрифти й меню записано ✔");
  }

  public static void writeSlot(UvK1 r, int slot, byte[] img, byte[] pack, String name, String ver, Flasher.Progress pr) throws IOException {
    if (slot < 1 || slot > 4) throw new IOException("Слот має бути 1…4");
    if (img.length > 0x1D800) throw new IOException("Програма завелика для слота (" + img.length + " байт, максимум 120832)");
    byte[] ri = r.cmd(0x0720, new byte[]{(byte) slot}, 2000);
    if (ri.length < 6) throw new IOException("Рація не підтримує мультизавантаження (потрібна F4HWN v7 Fusion / Service).");
    pr.on("Стираю слот " + slot + " (до 20 с)…");
    ok(r.cmd(0x0722, slotTs(slot), 25000), "Стирання слота");
    for (int o = 0; o < img.length; o += CHUNK) {
      int n = Math.min(CHUNK, img.length - o);
      ok(r.cmd(0x0724, wr(slot, 0x1000 + o, img, o, n), 2000), "Запис @" + o);
      if ((o / CHUNK) % 32 == 0) pr.on("Слот " + slot + ": " + (o * 100 / img.length) + "%");
    }
    byte[] h = new byte[64];
    p32(h, 0, 0x31424D46L); h[4] = 1; h[6] = 1; p32(h, 8, img.length); p32(h, 12, crc(img, 0, img.length));
    byte[] nm = (name == null ? "" : name).getBytes("US-ASCII"), vv = (ver == null ? "" : ver).getBytes("US-ASCII");
    System.arraycopy(nm, 0, h, 16, Math.min(15, nm.length)); System.arraycopy(vv, 0, h, 32, Math.min(15, vv.length));
    ok(r.cmd(0x0724, wr(slot, 0, h, 0, 64), 2000), "Запис заголовка");
    byte[] v = r.cmd(0x0726, new byte[]{(byte) slot}, 15000);
    if (v.length < 10 || (v[9] & 0xff) != 0) throw new IOException("Перевірка слота: " + (v.length >= 10 && (v[9] & 0xff) < ERR.length ? ERR[v[9] & 0xff] : "немає відповіді"));
    pr.on("Програму в слоті " + slot + " перевірено ✔");
    if (pack != null) writeAssets(r, slot, pack, pr);
  }
}
