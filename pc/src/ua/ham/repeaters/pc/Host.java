// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters.pc;

import android.app.Notification;
import android.content.Intent;
import android.net.Uri;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.*;
import java.lang.reflect.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.function.Consumer;
import org.json.*;

/**
 * Програма для ПК: той самий код і та сама сторінка, що в телефоні. Сторінку показує вікно Edge або Chrome,
 * а виклики Android.* йдуть сюди через локальний сервер 127.0.0.1, закритий одноразовим ключем.
 */
public class Host {
  static final int PORT = Integer.getInteger("repeaters.port", 47310); static final String KEY = key();
  public static final ScheduledExecutorService main = Executors.newSingleThreadScheduledExecutor(r -> { Thread t = new Thread(r, "main-ui"); t.setDaemon(true); return t; });
  public static volatile android.app.Activity activity; public static volatile Object bridge; public static volatile android.webkit.WebViewClient client; public static volatile String port = "";
  static HttpServer srv; static final Map<String, Method> M = new TreeMap<>(); static final Map<Integer, Consumer<Boolean>> asks = new ConcurrentHashMap<>(); static final Map<Integer, android.app.PendingIntent> notes = new ConcurrentHashMap<>(); static int askN;
  static volatile long seen, born = System.currentTimeMillis(); static volatile boolean quit, ready; static Process win;

  static String key() { byte[] b = new byte[24]; new java.security.SecureRandom().nextBytes(b); return Base64.getUrlEncoder().withoutPadding().encodeToString(b); }
  public static File base() { String d = System.getProperty("repeaters.dir"); if (d != null) return new File(d); String l = System.getenv("LOCALAPPDATA"); return l != null ? new File(l, "Repeaters-data") : new File(System.getProperty("user.home"), ".local/share/repeaters"); }
  public static File dir(String n) { File f = new File(base(), n); f.mkdirs(); return f; }
  public static File userDir(String n) { File f = new File(System.getProperty("user.home"), n); return n.equals("Pictures") ? new File(f, "Ефір") : f; }
  public static String version() { try (InputStream i = Host.class.getResourceAsStream("/version.txt")) { return new String(i.readAllBytes(), StandardCharsets.UTF_8).trim(); } catch (Exception e) { return "0"; } }
  static final Object LG = new Object();
  public static void log(Object o) { synchronized (LG) { File f = new File(base(), "log.txt"); try { base().mkdirs(); if (f.length() > 1 << 20) Files.move(f.toPath(), new File(base(), "log.old.txt").toPath(), StandardCopyOption.REPLACE_EXISTING); try (PrintWriter w = new PrintWriter(new OutputStreamWriter(new FileOutputStream(f, true), StandardCharsets.UTF_8))) { w.print(new Date() + " "); if (o instanceof Throwable) ((Throwable) o).printStackTrace(w); else w.println(o); } } catch (IOException ignored) {} } }
  public static void ui(Runnable r) { main.execute(() -> { try { r.run(); } catch (Throwable t) { log(t); } }); }

  // ---------- Java → сторінка ----------
  static final LinkedBlockingQueue<String> out = new LinkedBlockingQueue<>(20000); static volatile int gen;
  public static void js(String s) { if (gen > 0 && !out.offer(s)) log("черга до сторінки переповнена"); }
  static String q(String s) { return JSONObject.quote(s).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029"); }
  public static void ask(String t, String m, String y, String n, Consumer<Boolean> c) { int id; synchronized (asks) { id = ++askN; } asks.put(id, c); if (gen == 0) { asks.remove(id); c.accept(false); return; } js("pcAsk(" + id + "," + q(t) + "," + q(m) + "," + q(y) + "," + q(n) + ")"); }
  public static void note(int id, Notification n) {
    if (n.open != null) notes.put(id, n.open); boolean here = !hid && alive() && focus; if (!here && Tray.pop(n.title, n.text, n.sub, () -> { android.app.PendingIntent p = notes.remove(id); openWin(p); })) return; js("pcNote(" + id + "," + q(n.title) + "," + q(n.text + (n.sub.isEmpty() ? "" : "\n" + n.sub)) + ")"); }
  /** Те, що на телефоні відкриває інша програма. */
  public static void open(Intent i) {
    String a = i.getAction(); Object s = i.get(Intent.EXTRA_STREAM); if (s != null) { js("pcSave(" + q(Uri.parse(s.toString()).getLastPathSegment()) + ")"); return; }
    if (Intent.ACTION_SEND.equals(a)) { js("pcCopy(" + q(i.getStringExtra(Intent.EXTRA_TEXT)) + ")"); return; }
    if (Intent.ACTION_VIEW.equals(a) && i.getData() != null) { String u = i.getData().toString(); if (u.startsWith("https://") || u.startsWith("http://")) browse(u); return; }
    if (Intent.ACTION_DIAL.equals(a)) js("alert(" + q("Номер: " + i.getData().toString().replace("tel:", "") + ". Зателефонуйте з телефона.") + ")");
  }
  static final boolean WIN = System.getProperty("os.name").startsWith("Windows");
  static void browse(String u) { try { URI x = URI.create(u); if (WIN) java.awt.Desktop.getDesktop().browse(x); else new ProcessBuilder("xdg-open", x.toASCIIString()).start(); } catch (Exception e) { log(e); } }
  /** Поки працює приймач або ввімкнено «не гасити екран», комп'ютер не засинає. */
  public static synchronized void awake(boolean on) { js("pcAwake(" + on + ")"); }

  // ---------- сервер ----------
  static void send(HttpExchange x, int c, String type, byte[] b) throws IOException { x.getResponseHeaders().set("Content-Type", type); x.getResponseHeaders().set("X-Content-Type-Options", "nosniff"); x.sendResponseHeaders(c, b.length == 0 ? -1 : b.length); if (b.length > 0) try (OutputStream o = x.getResponseBody()) { o.write(b); } x.close(); }
  static void send(HttpExchange x, int c, String s) throws IOException { send(x, c, "text/plain; charset=utf-8", s.getBytes(StandardCharsets.UTF_8)); }
  static boolean mine(HttpExchange x) { String c = x.getRequestHeaders().getFirst("Cookie"); if (c != null) for (String p : c.split(";\\s*")) if (p.equals("rk=" + KEY)) return true; return false; }
  static String type(String n) { n = n.substring(n.lastIndexOf('.') + 1); switch (n) { case "html": return "text/html; charset=utf-8"; case "js": return "text/javascript; charset=utf-8"; case "css": return "text/css; charset=utf-8"; case "json": return "application/json; charset=utf-8"; case "svg": return "image/svg+xml"; case "png": return "image/png"; case "jpg": return "image/jpeg"; case "webp": return "image/webp"; case "wasm": return "application/wasm"; case "txt": return "text/plain; charset=utf-8"; case "wav": return "audio/wav"; case "webm": return "audio/webm"; default: return "application/octet-stream"; } }
  static byte[] res(String n) throws IOException { try (InputStream i = Host.class.getResourceAsStream(n)) { return i == null ? null : i.readAllBytes(); } }

  static void handle(HttpExchange x) throws IOException {
    String h = x.getRequestHeaders().getFirst("Host"), p = x.getRequestURI().getPath(), q = x.getRequestURI().getQuery(); if (!("127.0.0.1:" + PORT).equals(h)) { send(x, 403, "403"); return; }
    if (p.equals("/pc/show")) { long t = System.currentTimeMillis(); if (t - shown > 3000) { shown = t; if (alive() || hid) openWin(null); else window(""); } send(x, 200, "repeaters"); return; }
    if (p.equals("/") && q != null && (q.equals("k=" + KEY) || q.equals("k=" + KEY + "&bg"))) { x.getResponseHeaders().set("Set-Cookie", "rk=" + KEY + "; HttpOnly; SameSite=Strict; Path=/"); x.getResponseHeaders().set("Location", q.endsWith("&bg") ? "/index.html?bg" : "/index.html"); x.sendResponseHeaders(302, -1); x.close(); return; }
    if (!mine(x)) { send(x, 403, "Відкрийте програму «Ефір» з меню «Пуск»."); return; } String or = x.getRequestHeaders().getFirst("Origin"); if (or != null && !or.equals("http://127.0.0.1:" + PORT)) { send(x, 403, "403"); return; }
    if (p.startsWith("/pc/c/")) { call(x, p.substring(6)); return; } if (p.equals("/pc/ev")) { events(x); return; }
    if (p.equals("/pc/keep")) { // дані сторінки, яких браузер ще міг не записати на диск; забирає їх наступне вікно
      Path k = new File(base(), "keep.json").toPath(); synchronized (WL2) { if (x.getRequestMethod().equals("POST")) { Path t = new File(base(), "keep.part").toPath(); Files.write(t, x.getRequestBody().readAllBytes()); Files.move(t, k, StandardCopyOption.REPLACE_EXISTING); send(x, 200, ""); } else { byte[] b = Files.exists(k) ? Files.readAllBytes(k) : new byte[0]; Files.deleteIfExists(k); send(x, 200, "application/json; charset=utf-8", b); } } return; }
    if (p.equals("/pc/bt")) { JSONObject j = new JSONObject(new String(x.getRequestBody().readAllBytes(), StandardCharsets.UTF_8)); ui(() -> android.bluetooth.BluetoothGatt.event(j)); send(x, 200, ""); return; }
    if (p.startsWith("/pc/do/")) { x.getRequestBody().readAllBytes(); String r = act(p.substring(7), q == null ? "" : q); send(x, 200, r); return; }
    if (p.startsWith("/pc/dl/")) { String n = p.substring(7); File f = new File(dir("cache/share"), n); if (n.contains("/") || n.contains("\\") || n.startsWith(".") || !f.isFile()) { send(x, 404, "404"); return; } x.getResponseHeaders().set("Content-Disposition", "attachment"); send(x, 200, type(n), Files.readAllBytes(f.toPath())); return; }
    if (p.startsWith("/pc/x/")) { String u = "https://" + p.substring(6) + (q == null ? "" : "?" + q); android.webkit.WebResourceResponse r = client == null ? null : client.shouldInterceptRequest(null, () -> Uri.parse(u)); if (r == null || r.in == null) { send(x, r == null ? 404 : r.code, ""); return; } byte[] b; try (InputStream i = r.in) { b = i.readAllBytes(); } if (b.length > 0) x.getResponseHeaders().set("Cache-Control", "max-age=600"); send(x, r.code, r.mime == null ? "image/png" : r.mime, b); return; }
    if (p.equals("/pc/icon.png")) { send(x, 200, "image/png", res("/icon.png")); return; }
    byte[] b; if (p.equals("/pc/pc.js")) { b = res("/pc.js"); String s = new String(b, StandardCharsets.UTF_8).replace("/*M*/[]", new JSONArray(M.keySet()).toString()); b = s.getBytes(StandardCharsets.UTF_8); }
    else { if (p.contains("..") || p.contains("//")) { send(x, 404, "404"); return; } b = res("/assets" + p); if (b != null && p.equals("/index.html")) b = new String(b, StandardCharsets.UTF_8).replaceFirst("(?i)<head[^>]*>", "$0<script src=\"/pc/pc.js\"></script>").getBytes(StandardCharsets.UTF_8); }
    if (b == null) { send(x, 404, "404"); return; } x.getResponseHeaders().set("Cache-Control", "no-cache"); send(x, 200, type(p), b);
  }
  static volatile long shown;
  static Object conv(Object v, Class<?> t) { if (v == JSONObject.NULL) v = null; if (t == String.class) return v == null ? null : v instanceof Double && ((Double) v) % 1 == 0 ? String.valueOf(((Double) v).longValue()) : v.toString(); if (t == boolean.class) return Boolean.TRUE.equals(v); double d = v instanceof Number ? ((Number) v).doubleValue() : v instanceof Boolean ? (Boolean) v ? 1 : 0 : v instanceof String ? num((String) v) : 0; if (t == int.class) return (int) d; if (t == long.class) return (long) d; if (t == float.class) return (float) d; return d; }
  static double num(String s) { try { return Double.parseDouble(s); } catch (NumberFormatException e) { return 0; } }
  static void call(HttpExchange x, String n) throws IOException {
    Method m = M.get(n); String b = new String(x.getRequestBody().readAllBytes(), StandardCharsets.UTF_8); if (m == null) { send(x, 404, "404"); return; }
    JSONObject r = new JSONObject(); try { JSONArray a = new JSONArray(b); Class<?>[] t = m.getParameterTypes(); Object[] v = new Object[t.length]; for (int i = 0; i < v.length; i++) v[i] = conv(i < a.length() ? a.get(i) : null, t[i]); Object o = m.invoke(bridge, v); if (o != null) r.put("r", o); } catch (InvocationTargetException e) { log(e.getCause()); r.put("e", String.valueOf(e.getCause())); } catch (Exception e) { log(e); r.put("e", String.valueOf(e)); }
    send(x, 200, "application/json; charset=utf-8", r.toString().getBytes(StandardCharsets.UTF_8));
  }
  /** Потік команд для сторінки. Нове вікно забирає потік у старого. */
  static void events(HttpExchange x) throws IOException {
    int g; synchronized (out) { g = ++gen; out.clear(); } x.getResponseHeaders().set("Content-Type", "text/event-stream; charset=utf-8"); x.getResponseHeaders().set("Cache-Control", "no-store"); x.sendResponseHeaders(200, 0); seen = System.currentTimeMillis(); if (!ready) { ready = true; Boot.good(); log("вікно відкрито, версія " + version()); try { log("USB: libusb " + android.hardware.usb.UsbManager.lib() + ", COM-портів " + android.hardware.usb.UsbManager.ports().size()); } catch (Throwable e) { log(e); } }
    try (OutputStream o = x.getResponseBody()) { o.write("retry: 1000\n\n".getBytes()); o.flush(); while (g == gen && !quit) { String s = out.poll(2, TimeUnit.SECONDS); if (g != gen) { if (s != null) out.offer(s); break; } o.write((s == null ? ": .\n\n" : "data: " + q(s) + "\n\n").getBytes(StandardCharsets.UTF_8)); if (out.isEmpty()) o.flush(); seen = System.currentTimeMillis(); } } catch (IOException | InterruptedException ignored) {}
    if (g == gen && !quit) gone(g);
  }
  static String act(String n, String q) {
    try { String[] a = q.split("&"); switch (n) {
      case "ask": { Consumer<Boolean> c = asks.remove(Integer.parseInt(a[0])); if (c != null) ui(() -> c.accept(a[1].equals("1"))); return ""; }
      case "note": { android.app.PendingIntent p = notes.remove(Integer.parseInt(a[0])); if (p != null) p.fire(); return ""; }
      case "foc": focus = a[0].equals("1"); return ""; case "ready": { log("сторінка готова" + (hid ? " без вікна" : "")); android.app.PendingIntent p = after; after = null; if (p != null) p.fire(); return ""; }
      case "vis": ui(() -> activity.show(a[0].equals("1"))); return "";
      case "ports": { JSONArray l = new JSONArray(); for (com.fazecast.jSerialComm.SerialPort p : android.hardware.usb.UsbManager.ports()) l.put(new JSONArray().put(p.getSystemPortName()).put(p.getDescriptivePortName()).put(p.getVendorID()).put(p.getProductID())); return new JSONObject().put("cur", port).put("l", l).toString(); }
      case "port": port = q; activity.getSharedPreferences("pc", 0).edit().putString("port", port).apply(); return "";
      case "upd": return Update.state().toString(); case "check": Update.now(); return ""; case "restart": if (busy()) return "busy"; restart(); return ""; case "folder": { File f = q.equals("data") ? base() : userDir("Downloads"); if (WIN) new ProcessBuilder("explorer", f.getPath()).start(); else new ProcessBuilder("xdg-open", f.getPath()).start(); return ""; }
    } } catch (Exception e) { log(e); } return "";
  }

  // ---------- вікно ----------
  static String browser() {
    String o = System.getProperty("repeaters.browser"); if (o != null) return o; List<String> l = new ArrayList<>();
    if (WIN) for (String r : new String[]{"ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"}) { String b = System.getenv(r); if (b != null) { l.add(b + "\\Microsoft\\Edge\\Application\\msedge.exe"); } }
    if (WIN) for (String r : new String[]{"ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA"}) { String b = System.getenv(r); if (b != null) { l.add(b + "\\Google\\Chrome\\Application\\chrome.exe"); l.add(b + "\\BraveSoftware\\Brave-Browser\\Application\\brave.exe"); } }
    if (!WIN) for (String b : new String[]{"microsoft-edge", "google-chrome", "chromium", "chromium-browser", "brave-browser"}) for (String d : System.getenv("PATH").split(":")) l.add(d + "/" + b);
    for (String f : l) if (new File(f).canExecute()) return f; return null;
  }
  // ---------- робота у фоні ----------
  static volatile boolean focus = true, hid; static volatile android.app.PendingIntent after; static volatile boolean told; static final Object WL = new Object(), WL2 = new Object();
  static boolean alive() { return System.currentTimeMillis() - seen < 5000; }
  static Field fld(String c, String n) throws ReflectiveOperationException { Field f = Class.forName("ua.ham.repeaters." + c).getDeclaredField(n); f.setAccessible(true); return f; }
  static boolean mesh() { if (Boolean.getBoolean("repeaters.mesh")) return true; try { return fld("MeshService", "up").getBoolean(null) || fld("MainActivity", "meshOn").getBoolean(activity); } catch (ReflectiveOperationException e) { log(e); return false; } }
  static boolean alerts() { try { return fld("AlertService", "live").getBoolean(null); } catch (ReflectiveOperationException e) { return false; } }
  /** Вікно закрито. Якщо за мить воно не повернулося, плату далі веде та сама сторінка без вікна. */
  static void gone(int g) {
    focus = false; if (hid || !Tray.stay()) return; Thread t = new Thread(() -> { try { Thread.sleep(2000); } catch (InterruptedException e) { return; } if (g != gen || quit) return;
      ui(() -> { activity.show(false); try { fld("MeshService", "ui").set(null, null); } catch (ReflectiveOperationException e) { log(e); } }); boolean m = mesh(), al = alerts(); log("працюю у фоні" + (m ? ", плата на зв'язку" : "")); if (!told) { told = true; Tray.pop("«Ефір» працює у фоні", m ? "Повідомлення з плати з'являтимуться тут." : al ? "Тривоги з'являтимуться тут." : "Плату не підключено.", "Вийти: значок біля годинника, права кнопка миші", () -> openWin(null)); }
      if (m) synchronized (WL) { if (g != gen || quit) return; leave(4000); hid = true; launch("&bg", "--headless=new"); } }, "bg"); t.setDaemon(true); t.start();
  }
  /** Чекаємо, доки попередній браузер звільнить свою теку: інакше новий запуск віддасть адресу йому. */
  static void leave(long ms) { Process w = win; if (w == null) return; try { if (!w.waitFor(ms, TimeUnit.MILLISECONDS)) { log("вікно не закрилося саме"); w.descendants().forEach(ProcessHandle::destroy); w.destroy(); w.waitFor(2, TimeUnit.SECONDS); } } catch (InterruptedException ignored) {} }
  static void openWin(android.app.PendingIntent p) {
    Thread t = new Thread(() -> { synchronized (WL) {
      if (!hid && alive()) { if (p != null) p.fire(); if (android.bluetooth.BluetoothGatt.any() || busy()) { js("pcTop()"); if (!focus) Tray.pop("Вікно «Ефір» вже відкрите", "Натисніть його на панелі завдань: чат уже відкрито там.", "", null); return; } if (focus) { js("pcTop()"); return; } after = p; js("pcBye(1)"); leave(2500); }
      else { after = p; if (hid) { js("pcBye(1)"); leave(1500); hid = false; } }
      shown = System.currentTimeMillis(); window(""); } }, "open"); t.setDaemon(true); t.start();
  }
  static void window(String extra) { launch("", null); }
  static void launch(String extra, String flag) {
    String u = "http://127.0.0.1:" + PORT + "/?k=" + KEY + extra, b = browser(); if (b == null) { if (flag == null) browse(u); return; }
    try { List<String> c = new ArrayList<>(Arrays.asList(b, "--app=" + u, "--user-data-dir=" + dir("web").getPath(), "--no-first-run", "--no-default-browser-check", "--window-size=1100,820", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--autoplay-policy=no-user-gesture-required", "--enable-features=WebBluetoothNewPermissionsBackend", "--lang=uk")); if (flag != null) c.add(1, flag); for (String s : System.getProperty("repeaters.args", "").split(" ")) if (!s.isEmpty()) c.add(1, s); win = new ProcessBuilder(c).redirectErrorStream(true).redirectOutput(ProcessBuilder.Redirect.DISCARD).start(); } catch (IOException e) { log(e); if (flag == null) browse(u); else hid = false; }
  }
  static boolean busy() { try { Field f = activity.getClass().getDeclaredField("busy"); f.setAccessible(true); if (!f.getBoolean(activity)) return false; for (String n : new String[]{"termOn", "atsOn", "mcOn", "meshOn", "rssiOn", "scrOn"}) { Field g = activity.getClass().getDeclaredField(n); g.setAccessible(true); if (g.getBoolean(activity)) return false; } return true; } catch (ReflectiveOperationException e) { log(e); return false; } }
  static void stop() { if (quit) return; quit = true; if (hid && win != null) { js("pcBye(1)"); leave(1500); } Thread t = new Thread(() -> { try { Thread.sleep(6000); } catch (InterruptedException ignored) {} Runtime.getRuntime().halt(0); }); t.setDaemon(true); t.start(); try { main.submit(() -> activity.end()).get(4, TimeUnit.SECONDS); } catch (Exception e) { log(e); } srv.stop(0); System.exit(0); }
  static void restart() { js("pcBye()"); new Thread(() -> { try { Thread.sleep(400); String e = System.getProperty("jpackage.app-path"); if (e != null && !new File(e).exists()) { File g = new File(new File(e).getParentFile(), "Repeaters.exe"); e = g.exists() ? g.getPath() : null; } List<String> c = new ArrayList<>(); if (e != null) c.add(e); else { c.add(System.getProperty("java.home") + "/bin/java"); for (String k : System.getProperties().stringPropertyNames()) if (k.startsWith("repeaters.")) c.add("-D" + k + "=" + System.getProperty(k)); c.addAll(Arrays.asList("-cp", System.getProperty("java.class.path"), "ua.ham.repeaters.pc.Boot")); } c.add("--wait"); new ProcessBuilder(c).redirectErrorStream(true).redirectOutput(ProcessBuilder.Redirect.DISCARD).start(); } catch (Exception x) { log(x); } stop(); }).start(); }

  public static void main(String[] z) throws Exception {
    System.setProperty("sun.net.httpserver.nodelay", "true"); System.setProperty("java.net.useSystemProxies", "true"); boolean w = z.length > 0 && z[0].equals("--wait");
    for (int i = 0; ; i++) try { srv = HttpServer.create(new InetSocketAddress(InetAddress.getByName("127.0.0.1"), PORT), 50); break; } catch (BindException e) {
      if (!w) try { HttpURLConnection c = (HttpURLConnection) new URL("http://127.0.0.1:" + PORT + "/pc/show").openConnection(java.net.Proxy.NO_PROXY); c.setConnectTimeout(2000); c.setReadTimeout(3000); if (new String(c.getInputStream().readAllBytes()).equals("repeaters")) return; } catch (IOException ignored) {}
      if (i > (w ? 40 : 6)) { fail("Порт " + PORT + " зайнятий іншою програмою. Закрийте її й запустіть «Ефір» знову."); return; } Thread.sleep(500);
    }
    android.app.Activity a = (android.app.Activity) Class.forName("ua.ham.repeaters.MainActivity").getDeclaredConstructor().newInstance(); activity = a; port = a.getSharedPreferences("pc", 0).getString("port", ""); a.begin();
    for (Method m : bridge.getClass().getMethods()) if (m.isAnnotationPresent(android.webkit.JavascriptInterface.class)) { m.setAccessible(true); M.put(m.getName(), m); }
    srv.createContext("/", x -> { try { handle(x); } catch (IOException e) { x.close(); } catch (Throwable e) { log(e); x.close(); } }); srv.setExecutor(Executors.newCachedThreadPool(r -> { Thread t = new Thread(r, "web"); t.setDaemon(true); return t; })); srv.start(); window(""); Tray.start(); Update.start();
    main.scheduleAtFixedRate(() -> { long t = System.currentTimeMillis(); if (seen == 0 ? t - born > 90000 : t - seen > 12000) { if (Tray.stay() && seen > 0) { if (hid && win != null && !win.isAlive()) { hid = false; log("сторінка без вікна закрилася"); } return; } if (!busy()) new Thread(Host::stop).start(); } }, 5, 3, TimeUnit.SECONDS);
    new CountDownLatch(1).await();
  }
  static void fail(String m) { log(m); try { javax.swing.JOptionPane.showMessageDialog(null, m, "Ефір", javax.swing.JOptionPane.ERROR_MESSAGE); } catch (Throwable ignored) {} }
}
