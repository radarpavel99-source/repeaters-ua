// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters.pc;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.concurrent.TimeUnit;
import org.json.*;

/** Автооновлення: раз на 4 години дивиться останній випуск на GitHub, сам завантажує й перевіряє підпис. Нова версія вмикається з наступним запуском. */
class Update {
  static final String API = System.getProperty("repeaters.api", "https://api.github.com/repos/radarpavel99-source/repeaters-ua/releases/latest"); static final String WEB = System.getProperty("repeaters.web", "https://github.com/radarpavel99-source/repeaters-ua/releases/"); static volatile String st = "", ready = "", err = ""; static volatile int pct; static volatile boolean run;
  static JSONObject state() { return new JSONObject().put("cur", Host.version()).put("st", st).put("ready", ready).put("pct", pct).put("err", err); }
  static void start() { Thread t = new Thread(() -> { while (true) { try { Thread.sleep(3000); go(); Thread.sleep(TimeUnit.HOURS.toMillis(4)); } catch (InterruptedException e) { return; } } }, "update"); t.setDaemon(true); t.start(); } static void now() { new Thread(Update::go).start(); }
  static synchronized void go() {
    try { err = ""; st = "check"; HttpURLConnection c; JSONObject r = latest(); String v = r.getString("tag_name").replaceFirst("^v", ""); if (!v.matches("[0-9]+(\\.[0-9]+){1,2}")) throw new IOException("дивний номер версії"); JSONObject a = null; JSONArray l = r.getJSONArray("assets"); for (int i = 0; i < l.length(); i++) if (l.getJSONObject(i).getString("name").equals("Repeaters-PC.jar")) a = l.getJSONObject(i);
      String bad = ""; try { bad = new String(Files.readAllBytes(new File(Boot.app(), "bad.txt").toPath())); } catch (IOException ignored) {}
      if (a == null || !Boot.newer(v, Host.version()) || bad.equals("repeaters-" + v + ".jar")) { st = "ok"; return; } if (v.equals(ready)) { st = "ready"; return; }
      File f = new File(Boot.app(), "repeaters-" + v + ".jar"), p = new File(Boot.app(), "new.part"); if (!f.exists()) { st = "load"; c = get(a.getString("browser_download_url")); long n = a.optLong("size", 0), k = 0; if (n <= 0) n = c.getContentLengthLong(); if (n <= 0) throw new IOException("невідомий розмір файла"); if (n > 300L << 20) throw new IOException("завеликий файл"); try (InputStream i = c.getInputStream(); OutputStream o = new FileOutputStream(p)) { byte[] b = new byte[65536]; int m; while ((m = i.read(b)) > 0) { o.write(b, 0, m); k += m; pct = (int) (k * 100 / n); } } if (k != n) throw new IOException("файл завантажився не весь"); if (!v.equals(Boot.check(p))) { p.delete(); throw new IOException("підпис оновлення не збігся"); } Files.move(p.toPath(), f.toPath(), StandardCopyOption.REPLACE_EXISTING); }
      ready = v; st = "ready"; Host.js("pcUpd()");
    } catch (Exception e) { st = "err"; err = "" + e.getMessage(); Host.log(e); }
  }
  /** api.github.com обмежує запити з однієї адреси (403 або 429): тоді версію беремо зі звичайного посилання на випуск. Підпис файла перевіряється так само. */
  static JSONObject latest() throws IOException {
    try { return new JSONObject(text(get(API))); } catch (IOException e) { if (!("" + e.getMessage()).matches("HTTP (403|429)")) throw e; }
    java.util.regex.Matcher m = java.util.regex.Pattern.compile("^\\S+ ([0-9]+(\\.[0-9]+){1,2}),").matcher(text(get(WEB + "latest/download/Repeaters-PC-check.txt"))); if (!m.find()) throw new IOException("GitHub відповів незрозуміло");
    return new JSONObject().put("tag_name", "v" + m.group(1)).put("assets", new JSONArray().put(new JSONObject().put("name", "Repeaters-PC.jar").put("browser_download_url", WEB + "download/v" + m.group(1) + "/Repeaters-PC.jar")));
  }
  static String text(HttpURLConnection c) throws IOException { try (InputStream i = c.getInputStream()) { return new String(i.readAllBytes(), StandardCharsets.UTF_8); } }
  static HttpURLConnection get(String u) throws IOException { HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection(); c.setConnectTimeout(20000); c.setReadTimeout(60000); c.setRequestProperty("User-Agent", "RepeatersUA-PC"); if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode()); return c; }
}
