// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.zip.CRC32;

/**
 * Застосунки прошивки F4HWN (.app): список, встановлення, видалення.
 * До 7.x — окремі місця по 8 КБ (заголовок версії 1); від 8.0 — спільні сторінки по 4 КБ (версія 2).
 * Що саме в рації, визначається її відповідями, а не назвою прошивки.
 */
class AppPool {
  static final int HDR = 64, SEC = 0x1000, ASSET = 0x100, ASSET_MAX = 0xF00, MAP = 0x64, MAP_MAX = 64, SLOTS2 = 96, PAGES = 192, CHUNK = 128;
  static final String[] ST = {"гаразд", "немає такого місця", "місце порожнє", "застосунок для іншої версії прошивки", "запис не завершено", "хибний розмір",
      "контрольна сума не збіглася", "хибна адреса в пам'яті", "рація відхилила запис", "у прошивці немає потрібної можливості", "ланцюжок перервано"};
  static String st(int s) { return s >= 0 && s < ST.length ? ST[s] : "код " + s; }
  interface Log { void p(String s); }
  static class App { int slot, ver, st; byte[] h; List<Integer> pages; String name() { return str(h, 20); } String version() { return str(h, 36); } }

  /** GOGUFW 5 уміє читати місця (0x0760), але формат має старий, окремими місцями. */
  boolean old; final UvK1 r; final Log log; boolean pool; int slots;
  final TreeMap<Integer, App> apps = new TreeMap<>();
  AppPool(UvK1 r, Log log) { this.r = r; this.log = log; }

  static int u16(byte[] b, int o) { return (b[o] & 255) | (b[o + 1] & 255) << 8; }
  static long u32(byte[] b, int o) { return u16(b, o) | (long) u16(b, o + 2) << 16; }
  static String str(byte[] b, int o) { StringBuilder s = new StringBuilder(); for (int i = 0; i < 16 && b[o + i] != 0; i++) { int c = b[o + i] & 255; s.append(c > 31 && c < 127 ? (char) c : '?'); } return s.toString(); }
  static boolean magic(byte[] h) { return h.length >= HDR && h[0] == 'F' && h[1] == 'A' && h[2] == 'P' && h[3] == '1'; }
  static long crc(byte[] b, int o, int n) { CRC32 c = new CRC32(); c.update(b, o, n); return c.getValue(); }
  static int secs(int n) { return (n + SEC - 1) / SEC; }

  /** null — файл цілий; інакше пояснення. */
  static String bad(byte[] b) {
    if (!magic(b)) return "це не застосунок F4HWN (.app)";
    int v = u16(b, 4); if (v != 1 && v != 2) return "невідома версія формату " + v;
    long cs = u32(b, 8); int as = u16(b, 60);
    if (cs <= 0 || cs > 0x40000 || HDR + cs + as != b.length) return "розмір файла не збігається із заголовком";
    if (v == 1 && (cs > SEC || as > ASSET_MAX)) return "застосунок завеликий";
    if (crc(b, HDR, (int) cs) != u32(b, 12)) return "файл пошкоджено: контрольна сума коду";
    if (as > 0 && (crc(b, HDR + (int) cs, as) & 0xffff) != u16(b, 62)) return "файл пошкоджено: контрольна сума даних";
    return null;
  }

  private byte[] ask(int id, byte[] d, int ms, int tries) throws IOException {
    IOException e = null; for (int i = 0; i < tries; i++) try { return r.cmd(id, d, ms); } catch (IOException x) { e = x; } throw e;
  }
  private static byte[] req(int slot, int off, int len, byte[] data) {
    byte[] d = new byte[12 + (data == null ? 0 : data.length)]; d[0] = (byte) slot;
    for (int i = 0; i < 4; i++) d[2 + i] = (byte) (off >> 8 * i); d[6] = (byte) len; d[7] = (byte) (len >> 8);
    d[8] = 0x6a; d[9] = 0x39; d[10] = 0x57; d[11] = 0x64; if (data != null) System.arraycopy(data, 0, d, 12, data.length); return d;
  }
  private byte[] info(int slot) throws IOException { byte[] a = ask(0x0730, new byte[]{(byte) slot}, 1500, 3); if (a.length < 6 + HDR) throw new IOException("Незрозуміла відповідь рації"); return a; }
  private int erase(int slot, int flag) throws IOException { return ask(0x0732, new byte[]{(byte) slot, (byte) flag, 0x6a, 0x39, 0x57, 0x64}, 15000, 2)[5] & 255; }
  private byte[] read(int slot, int off, int len) throws IOException {
    byte[] a = ask(0x0760, req(slot, off, len, null), 2000, 3); if ((a[5] & 255) != 0 || a.length < 12 + len) throw new IOException("Не вдалося прочитати місце " + slot + ": " + st(a[5] & 255));
    return Arrays.copyOfRange(a, 12, 12 + len);
  }
  private void write(int slot, int off, byte[] d, int[] done, int total) throws IOException {
    for (int o = 0; o < d.length; o += CHUNK) {
      byte[] c = Arrays.copyOfRange(d, o, Math.min(d.length, o + CHUNK)); int s = ask(0x0734, req(slot, off + o, c.length, c), 1500, 5)[5] & 255;
      if (s != 0) throw new IOException("Запис застосунку зупинено: " + st(s));
      if (total > 0) { int was = done[0] * 10 / total; done[0] += c.length; if (done[0] * 10 / total != was) log.p("Записую застосунок… " + done[0] * 100 / total + "%"); }
    }
  }
  private List<Integer> map(int slot) throws IOException {
    int size = 4 + 2 * MAP_MAX; ByteArrayOutputStream o = new ByteArrayOutputStream(); for (int a = 0; a < size; a += CHUNK) o.write(read(slot, MAP + a, Math.min(CHUNK, size - a)));
    byte[] b = o.toByteArray(); int n = b[2] & 255; if (n > MAP_MAX || (crc(b, 2, 2 + 2 * n) & 0xffff) != u16(b, 0)) return null;
    List<Integer> l = new ArrayList<>(); for (int i = 0; i < n; i++) l.add(u16(b, 4 + 2 * i)); return l;
  }
  static byte[] mkMap(List<Integer> p) {
    byte[] b = new byte[4 + 2 * p.size()]; b[2] = (byte) p.size(); for (int i = 0; i < p.size(); i++) { b[4 + 2 * i] = (byte) (int) p.get(i); b[5 + 2 * i] = (byte) (p.get(i) >> 8); }
    long c = crc(b, 2, b.length - 2); b[0] = (byte) c; b[1] = (byte) (c >> 8); return b;
  }

  /** Скільки місць є й що в них. */
  void scan() throws IOException {
    byte[] f; try { f = ask(0x0730, new byte[]{0}, 1500, 2); } catch (IOException e) { throw new IOException("Ця прошивка не вміє додавати застосунки. Потрібна F4HWN 6.0 або новіша для UV-K1 / K5 V3"); }
    if (f.length < 6 + HDR) throw new IOException("Незрозуміла відповідь рації");
    try { byte[] a = r.cmd(0x0760, req(0, 0, 4, null), 1200); pool = !old && a.length >= 12 && a[5] == 0; } catch (IOException e) { pool = false; }
    apps.clear(); slots = 0;
    for (int s = 0; s < 128; s++) {
      byte[] a = s == 0 ? f : info(s); int t = a[5] & 255; if (t == 1) break; slots = s + 1; byte[] h = Arrays.copyOfRange(a, 6, 6 + HDR);
      if (!magic(h) || pool && u16(h, 4) != 2) continue;
      App x = new App(); x.slot = s; x.h = h; x.st = t; x.ver = u16(h, 4); if (pool) x.pages = map(s); apps.put(s, x);
      log.p("Читаю застосунки… знайдено " + apps.size());
    }
    if (slots == 0) throw new IOException("Рація не повідомила жодного місця для застосунків");
  }
  int free() { if (!pool) return slots - apps.size(); int u = 0; for (App a : apps.values()) u += 1 + (a.pages == null ? 0 : a.pages.size()); return PAGES - u; }

  /** Ставить застосунок; повертає номер місця. Заголовок пишеться останнім: обірваний запис рація не запустить. */
  int install(byte[] b) throws IOException {
    String e = bad(b); if (e != null) throw new IOException(e); int v = u16(b, 4);
    if (pool && v == 1) throw new IOException("Застосунок зібрано для F4HWN 6–7, а в рації новіша прошивка з іншим форматом. Дочекайтеся оновленої версії. У рації нічого не змінено");
    if (!pool && v == 2) throw new IOException("Застосунок зібрано для F4HWN 8 і новіших, у рації старіша прошивка. У рації нічого не змінено");
    byte[] h = Arrays.copyOf(b, HDR); int cs = (int) u32(b, 8), as = u16(b, 60); byte[] code = Arrays.copyOfRange(b, HDR, HDR + cs), as1 = Arrays.copyOfRange(b, HDR + cs, HDR + cs + Math.min(as, ASSET_MAX)), as2 = Arrays.copyOfRange(b, HDR + cs + as1.length, b.length);
    int slot = -1; String nm = str(h, 20); for (App a : apps.values()) if (a.name().equals(nm)) { slot = a.slot; break; }
    TreeSet<Integer> used = new TreeSet<>(apps.keySet());
    for (App a : apps.values()) if (pool) { if (a.pages == null) throw new IOException("У місці " + a.slot + " пошкоджений застосунок «" + a.name() + "». Спершу видаліть його"); if (a.slot != slot) used.addAll(a.pages); }
    if (slot < 0) { for (int s = 0; s < slots && slot < 0; s++) if (!used.contains(s)) slot = s; if (slot < 0) throw new IOException("Вільного місця немає: видаліть якийсь застосунок"); }
    used.add(slot); int[] done = {0}; int total = b.length - HDR, s;
    if (pool) {
      int n = secs(cs) + secs(as2.length) + (u16(h, 18) >> 4 & 15); List<Integer> p = new ArrayList<>();
      for (int i = SLOTS2; i < PAGES && p.size() < n; i++) if (!used.contains(i)) p.add(i);
      for (int i = SLOTS2 - 1; i >= 0 && p.size() < n; i--) if (!used.contains(i)) p.add(i);
      if (n > MAP_MAX || p.size() < n) throw new IOException("Замало місця: треба " + (n + 1) + " сторінок. Видаліть якийсь застосунок");
      if ((s = erase(slot, 0)) != 0) throw new IOException("Рація не стерла місце: " + st(s));
      write(slot, MAP, mkMap(p), done, 0);
      if ((s = erase(slot, 2)) != 0) throw new IOException("Рація не стерла сторінки: " + st(s));
      write(slot, SEC, code, done, total); write(slot, ASSET, as1, done, total); write(slot, (1 + secs(cs)) * SEC, as2, done, total);
      for (int o = 0; o < cs; o += CHUNK) { int k = Math.min(CHUNK, cs - o); if (!Arrays.equals(read(slot, SEC + o, k), Arrays.copyOfRange(code, o, o + k))) throw new IOException("Перевірка не збіглася. Спробуйте ще раз"); }
    } else {
      if ((s = erase(slot, 0)) != 0) throw new IOException("Рація не стерла місце: " + st(s));
      write(slot, SEC, code, done, total); write(slot, ASSET, as1, done, total);
    }
    write(slot, 0, h, done, 0);
    s = ask(0x0736, new byte[]{(byte) slot}, 7000, 3)[5] & 255;
    if (s != 0) { erase(slot, pool ? 1 : 0); throw new IOException("Рація не прийняла застосунок: " + st(s) + ". Його прибрано" + (s == 3 || s == 9 ? "; потрібна новіша прошивка F4HWN" : "")); }
    return slot;
  }
  void remove(int slot, String name) throws IOException {
    App a = apps.get(slot); if (a == null || !a.name().equals(name)) throw new IOException("У місці " + (slot + 1) + " уже інше. Оновіть список");
    int s = erase(slot, pool ? 1 : 0); if (s != 0) throw new IOException("Рація не стерла застосунок: " + st(s));
    if (magic(Arrays.copyOfRange(info(slot), 6, 6 + HDR))) throw new IOException("Застосунок не стерся");
  }
}
