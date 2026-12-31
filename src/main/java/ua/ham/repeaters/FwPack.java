// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/** Розбирає файли прошивки ESP32 (.zip або .bin): що це, куди писати і чи все на місці. */
public class FwPack {
  public static class Part { public String name; public int off; public byte[] d; Part(String n, int o, byte[] b) { name = n; off = o; d = b; } }
  /** Один спосіб прошити: full — повний набір, merged — усе одним файлом (стирає налаштування), app — лише програма. */
  public static class Opt { public String kind, from, title = "", ver = "", date = "", psram = "", warn = ""; public int needMb, chip = -1; public final List<Part> parts = new ArrayList<>(); /** Розділи з файлами налаштувань: {адреса, розмір}. */ public List<int[]> wipe = new ArrayList<>(); }
  static class Row { int type, sub, off, size; String name; }

  final Map<String, byte[]> files = new LinkedHashMap<>(); long total;
  public void add(String name, byte[] b) throws IOException {
    if (b.length > 4 && b[0] == 'P' && b[1] == 'K' && b[2] == 3 && b[3] == 4) {
      String base = name.replaceAll("(?i)\\.zip$", "");
      try (ZipInputStream in = new ZipInputStream(new ByteArrayInputStream(b))) {
        ZipEntry e; while ((e = in.getNextEntry()) != null) {
          if (e.isDirectory() || !e.getName().toLowerCase().endsWith(".bin") || e.getName().contains("__MACOSX")) continue;
          ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] t = new byte[16384]; int n; while ((n = in.read(t)) > 0) { o.write(t, 0, n); if ((total += n) > 80L << 20) throw new IOException("Архів завеликий"); }
          files.put(base + "/" + e.getName(), o.toByteArray());
        }
      }
    } else { total += b.length; files.put(name, b); }
  }
  static int i32(byte[] b, int o) { return (int) EspFlasher.u32(b, o); }
  static boolean pt(byte[] b, int o) { return b.length > o + 32 && (b[o] & 255) == 0xAA && b[o + 1] == 0x50; }
  static String kind(byte[] b) {
    if (pt(b, 0x8000)) return "merged"; if (b.length <= 0x2000 && pt(b, 0)) return "table";
    if (b.length > 0x40 && (b[0] & 255) == 0xE9) return i32(b, 0x20) == 0xABCD5432 ? "app" : b.length <= 0x10000 ? "boot" : "?";
    if (b.length == 0x2000 && i32(b, 0) == 1 && b[4] == -1) return "otadata"; return "?";
  }
  static List<Row> table(byte[] b, int o) {
    List<Row> l = new ArrayList<>(); for (; o + 32 <= b.length && pt2(b, o); o += 32) { Row r = new Row(); r.type = b[o + 2] & 255; r.sub = b[o + 3] & 255; r.off = i32(b, o + 4); r.size = i32(b, o + 8); r.name = str(b, o + 12, 16); l.add(r); } return l;
  }
  static boolean pt2(byte[] b, int o) { return (b[o] & 255) == 0xAA && b[o + 1] == 0x50; }
  static String str(byte[] b, int o, int n) { int e = o; while (e < o + n && b[e] > 31 && b[e] < 127) e++; return new String(b, o, e - o); }
  static Row find(List<Row> t, int type, int sub) { for (Row r : t) if (r.type == type && r.sub == sub) return r; return null; }
  static Row slot(List<Row> t) { Row r = find(t, 0, 0x10); return r != null ? r : find(t, 0, 0); }
  static List<int[]> data(List<Row> t, int from) { List<int[]> l = new ArrayList<>(); for (Row r : t) if (r.type == 1 && r.sub >= 0x81 && r.sub <= 0x83 && r.off >= from && r.size > 0 && r.size <= 16 << 20) l.add(new int[]{r.off, r.size}); return l; }
  static int end(List<Row> t) { int m = 0; for (Row r : t) m = Math.max(m, r.off + r.size); return m; }
  static int mb(int bytes) { int m = 1; while (((long) m << 20) < bytes) m *= 2; return m; }
  /** Цілість програми: довжина за сегментами й дописаний SHA-256. */
  static void check(byte[] b, int at) throws IOException {
    int n = b[at + 1] & 255; long p = at + 24; for (int i = 0; i < n; i++) { if (p + 8 > b.length) throw new IOException("файл обрізаний"); p += 8 + EspFlasher.u32(b, (int) p + 4); }
    p = at + ((p - at) / 16 + 1) * 16; if (p + (b[at + 23] == 1 ? 32 : 0) > b.length) throw new IOException("файл обрізаний");
    if (b[at + 23] == 1) try { java.security.MessageDigest m = java.security.MessageDigest.getInstance("SHA-256"); m.update(b, at, (int) p - at); if (!Arrays.equals(m.digest(), Arrays.copyOfRange(b, (int) p, (int) p + 32))) throw new IOException("контрольна сума не збігається"); } catch (java.security.NoSuchAlgorithmException e) { throw new IOException(e); }
  }
  static boolean has(byte[] b, String s) { byte[] q = s.getBytes(); o: for (int i = 0; i + q.length <= b.length; i++) { if (b[i] != q[0]) continue; for (int k = 1; k < q.length; k++) if (b[i + k] != q[k]) continue o; return true; } return false; }
  static void info(Opt o, byte[] b, int at, String name) throws IOException {
    check(b, at); o.chip = (b[at + 12] & 255) | (b[at + 13] & 255) << 8; if (i32(b, at + 32) == 0xABCD5432) { o.ver = str(b, at + 48, 32); o.title = str(b, at + 80, 32); o.date = str(b, at + 128, 16); }
    String l = name.toLowerCase(); o.psram = has(b, "PSRAM=opi") ? "ospi" : has(b, "PSRAM=enabled") ? "qspi" : l.contains("ospi") ? "ospi" : l.contains("qspi") ? "qspi" : "";
    if (l.contains("t-embed") || l.contains("tembed")) o.warn = "Це прошивка для LILYGO T-Embed, а не для ATS Mini.";
  }
  static String dir(String n) { int i = n.lastIndexOf('/'); return i < 0 ? "" : n.substring(0, i); }
  static String base(String n) { return n.substring(n.lastIndexOf('/') + 1); }

  public final List<String> bad = new ArrayList<>();
  public List<Opt> plan() {
    Map<String, List<String>> g = new LinkedHashMap<>(); for (String n : files.keySet()) g.computeIfAbsent(dir(n), k -> new ArrayList<>()).add(n);
    List<Opt> out = new ArrayList<>(); List<Integer> seen = new ArrayList<>();
    for (List<String> l : g.values()) {
      List<String> apps = new ArrayList<>(); String boot = null, tab = null, ota = null, fs = null; boolean many = false;
      for (String n : l) { byte[] b = files.get(n); if (l.size() > 2 && base(n).toLowerCase().matches("(spiffs|littlefs)\\.bin")) { fs = n; continue; } switch (kind(b)) { case "app": apps.add(n); break; case "boot": many |= boot != null; boot = n; break; case "table": many |= tab != null; tab = n; break; case "otadata": ota = n; break;
        case "merged": try { if (seen.contains(Arrays.hashCode(b))) break; seen.add(Arrays.hashCode(b)); Opt o = new Opt(); o.kind = "merged"; o.from = n; List<Row> t = table(b, 0x8000); Row s = slot(t); int b0 = (b[0] & 255) == 0xFF && b.length > 0x1000 ? 0x1000 : 0; if ((b[b0] & 255) != 0xE9 || s == null || s.off + 64 > b.length) throw new IOException("немає завантажувача або програми"); if ((b[s.off] & 255) != 0xE9) { s = find(t, 0, 0); if (s == null || (b[s.off] & 255) != 0xE9) throw new IOException("у файлі немає програми"); } info(o, b, s.off, n); o.wipe = data(t, b.length); o.needMb = mb(Math.max(end(t), b.length)); o.parts.add(new Part("Прошивка", 0, b)); out.add(o); } catch (Exception e) { bad.add(base(n) + ": " + why(e)); } break;
        default: bad.add(base(n) + ": невідомий вміст, не записуватиметься"); } }
      if (many) { boot = tab = null; bad.add("Кілька наборів файлів разом: виберіть архів саме для вашого пристрою"); }
      for (String n : apps) try {
        byte[] b = files.get(n); if (seen.contains(Arrays.hashCode(b))) continue; seen.add(Arrays.hashCode(b)); Opt o = new Opt(); o.from = n; info(o, b, 0, n);
        if (boot != null && tab != null && apps.size() == 1) {
          byte[] tb = files.get(tab); List<Row> t = table(tb, 0); Row s = slot(t), od = find(t, 1, 0); if (s == null) throw new IOException("у таблиці розділів немає місця для програми"); if (b.length > s.size) throw new IOException("програма не вміщується у свій розділ");
          int bc = (files.get(boot)[12] & 255); if (bc != o.chip) throw new IOException("завантажувач для іншого чипа");
          o.kind = "full"; o.needMb = mb(end(t)); o.parts.add(new Part("Завантажувач", o.chip == 0 ? 0x1000 : 0, files.get(boot))); o.parts.add(new Part("Розділи", 0x8000, tb)); if (od != null) o.parts.add(new Part("Вибір розділу", od.off, ota != null ? files.get(ota) : otadata())); o.parts.add(new Part("Прошивка", s.off, b));
          if (fs != null) { Row d = find(t, 1, 0x82); if (d == null) d = find(t, 1, 0x83); if (d == null || files.get(fs).length > d.size) throw new IOException("файли сторінки налаштувань не підходять до таблиці розділів"); o.parts.add(new Part("Сторінка налаштувань", d.off, files.get(fs))); }
        } else { o.kind = "app"; o.parts.add(new Part("Прошивка", -1, b)); }
        out.add(o);
      } catch (Exception e) { bad.add(base(n) + ": " + why(e)); }
    }
    return out;
  }
  static String why(Exception e) { return e instanceof IOException && e.getMessage() != null ? e.getMessage() : "пошкоджений файл"; }
  /** Позначка «запускати перший розділ» — те саме, що boot_app0.bin. */
  static byte[] otadata() { byte[] b = new byte[0x2000]; Arrays.fill(b, (byte) 0xFF); System.arraycopy(EspFlasher.le(1), 0, b, 0, 4); System.arraycopy(EspFlasher.le(0x4743989AL), 0, b, 28, 4); return b; }
  /** На платі мультипрошивка: звичайне оновлення затерло б меню або зламало повернення в нього. */
  public static void notMulti(byte[] devTable) throws IOException { for (Row r : table(devTable, 0)) if (r.name.equals("meshtas")) throw new IOException("На платі мультипрошивка. Оновлюйте її в рамці «Мультипрошивка українською». Щоб повернути одну прошивку, запишіть її начисто."); }
  /** Для «лише програми»: місце беремо з таблиці розділів самого приймача. */
  public static List<Part> place(Opt o, byte[] devTable) throws IOException {
    notMulti(devTable); List<Row> t = table(devTable, 0); Row s = slot(t), od = find(t, 1, 0); byte[] b = o.parts.get(0).d; if (s == null) throw new IOException("На пристрої не знайдено таблиці розділів. Потрібна повна прошивка, а не файл оновлення.");
    if (b.length > s.size) throw new IOException("Прошивка (" + b.length / 1024 + " КБ) не вміщується в розділ пристрою (" + s.size / 1024 + " КБ). Потрібна повна прошивка.");
    List<Part> l = new ArrayList<>(); l.add(new Part("Прошивка", s.off, b)); if (od != null) l.add(new Part("Вибір розділу", od.off, otadata())); return l;
  }
}
