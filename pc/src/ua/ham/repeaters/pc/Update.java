package ua.ham.repeaters.pc;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.concurrent.TimeUnit;
import org.json.*;

/** Автооновлення: раз на 4 години дивиться останній випуск на GitHub, сам завантажує й перевіряє підпис. Нова версія вмикається з наступним запуском. */
class Update {
  static final String API = System.getProperty("repeaters.api", "https://api.github.com/repos/radarpavel99-source/repeaters-ua/releases/latest"); static volatile String st = "", ready = "", err = ""; static volatile int pct; static volatile boolean run;
  static JSONObject state() { return new JSONObject().put("cur", Host.version()).put("st", st).put("ready", ready).put("pct", pct).put("err", err); }
  static void start() { Thread t = new Thread(() -> { while (true) { try { Thread.sleep(3000); go(); Thread.sleep(TimeUnit.HOURS.toMillis(4)); } catch (InterruptedException e) { return; } } }, "update"); t.setDaemon(true); t.start(); } static void now() { new Thread(Update::go).start(); }
  static synchronized void go() {
    try { err = ""; st = "check"; HttpURLConnection c = get(API); JSONObject r = new JSONObject(new String(c.getInputStream().readAllBytes(), StandardCharsets.UTF_8)); String v = r.getString("tag_name").replaceFirst("^v", ""); if (!v.matches("[0-9]+(\\.[0-9]+){1,2}")) throw new IOException("дивний номер версії"); JSONObject a = null; JSONArray l = r.getJSONArray("assets"); for (int i = 0; i < l.length(); i++) if (l.getJSONObject(i).getString("name").equals("Repeaters-PC.jar")) a = l.getJSONObject(i);
      String bad = ""; try { bad = new String(Files.readAllBytes(new File(Boot.app(), "bad.txt").toPath())); } catch (IOException ignored) {}
      if (a == null || !Boot.newer(v, Host.version()) || bad.equals("repeaters-" + v + ".jar")) { st = "ok"; return; } if (v.equals(ready)) { st = "ready"; return; }
      File f = new File(Boot.app(), "repeaters-" + v + ".jar"), p = new File(Boot.app(), "new.part"); if (!f.exists()) { st = "load"; long n = a.getLong("size"), k = 0; if (n > 300L << 20) throw new IOException("завеликий файл"); c = get(a.getString("browser_download_url")); try (InputStream i = c.getInputStream(); OutputStream o = new FileOutputStream(p)) { byte[] b = new byte[65536]; int m; while ((m = i.read(b)) > 0) { o.write(b, 0, m); k += m; pct = (int) (k * 100 / n); } } if (k != n) throw new IOException("файл завантажився не весь"); if (!v.equals(Boot.check(p))) { p.delete(); throw new IOException("підпис оновлення не збігся"); } Files.move(p.toPath(), f.toPath(), StandardCopyOption.REPLACE_EXISTING); }
      ready = v; st = "ready"; Host.js("pcUpd()");
    } catch (Exception e) { st = "err"; err = "" + e.getMessage(); Host.log(e); }
  }
  static HttpURLConnection get(String u) throws IOException { HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection(); c.setConnectTimeout(20000); c.setReadTimeout(60000); c.setRequestProperty("User-Agent", "RepeatersUA-PC"); if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode()); return c; }
}
