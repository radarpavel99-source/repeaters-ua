// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import android.app.*;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.*;

/** Повітряна тривога для вибраних районів. Дані: https://neptun.in.ua/ — відкритий API без ключа, не частіше ніж раз на 5 с. Не заміна офіційному оповіщенню. */
public class AlertService extends Service {
  static final String API = System.getProperty("repeaters.alerts", "https://neptun.in.ua/api/v1/alerts"), RUN = "alert_run", RED = "alert_red", YEL = "alert_yel", INF = "alert_inf";
  static final AlertCore core = new AlertCore(); static volatile String err = ""; static volatile boolean live; private static volatile Thread th; private PowerManager.WakeLock wl;

  static SharedPreferences sp(Context c) { return c.getSharedPreferences("alert", 0); }
  static JSONObject cfg(Context c) { try { return new JSONObject(sp(c).getString("cfg", "{}")); } catch (Exception e) { return new JSONObject(); } }
  static boolean want(Context c) { JSONObject j = cfg(c); JSONArray a = j.optJSONArray("areas"); return j.optBoolean("on") && a != null && a.length() > 0; }
  static void begin(Context c) { if (!want(c)) { end(c); return; } try { Intent i = new Intent(c, AlertService.class); if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i); } catch (Exception e) { err = "телефон не дав запустити службу"; } }
  static void end(Context c) { try { c.stopService(new Intent(c, AlertService.class)); } catch (Exception ignored) {} }
  static void config(Context c, String s) {
    sp(c).edit().putString("cfg", s).apply();
    synchronized (core) { try { core.config(new JSONObject(s).getJSONArray("areas")); } catch (Exception ignored) {} sp(c).edit().putString("st", core.save()).apply(); }
    begin(c); Thread t = th; if (t != null) t.interrupt();
  }
  static String state() {
    synchronized (core) { try { JSONObject a = new JSONObject(); for (AlertCore.Area r : core.areas) { AlertCore.On v = core.on.get(r.k); if (v != null) a.put(r.k, new JSONObject().put("red", v.red).put("since", v.since)); } return new JSONObject().put("live", live).put("ok", core.okAt).put("lost", core.lost).put("stale", core.stale).put("err", err).put("act", a).toString(); } catch (Exception e) { return "{}"; } }
  }

  static void channels(Context c) {
    if (Build.VERSION.SDK_INT < 26) return; NotificationManager nm = c.getSystemService(NotificationManager.class);
    NotificationChannel r = new NotificationChannel(RED, "Тривога: гучно", NotificationManager.IMPORTANCE_HIGH), y = new NotificationChannel(YEL, "Тривога: звичайне сповіщення", NotificationManager.IMPORTANCE_HIGH);
    r.setSound(android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_ALARM), new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_ALARM).build()); r.enableVibration(true); r.setVibrationPattern(new long[]{0, 800, 300, 800, 300, 800});
    nm.createNotificationChannel(r); nm.createNotificationChannel(y); nm.createNotificationChannel(new NotificationChannel(INF, "Відбій і зв'язок із Нептуном", NotificationManager.IMPORTANCE_HIGH)); nm.createNotificationChannel(new NotificationChannel(RUN, "Стеження за тривогами", NotificationManager.IMPORTANCE_LOW));
  }
  static PendingIntent open(Context c) { return PendingIntent.getActivity(c, 79, new Intent(c, MainActivity.class).putExtra("tab", "al").addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); }
  static Notification.Builder nb(Context c, String ch) { channels(c); return (Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, ch) : new Notification.Builder(c)).setSmallIcon(android.R.drawable.stat_sys_warning).setContentIntent(open(c)); }
  static void note(Context c, int id, String ch, String t, String x) {
    try { c.getSystemService(NotificationManager.class).notify(id, nb(c, ch).setContentTitle(t).setContentText(x).setStyle(new Notification.BigTextStyle().bigText(x)).setCategory(Notification.CATEGORY_ALARM).setAutoCancel(true).build()); } catch (Exception ignored) {}
  }
  static String hm(long t) { return new SimpleDateFormat("HH:mm", Locale.ROOT).format(new Date(t)); }
  /** kind: red, yel, end, info. У застосунку — звук на ПК і голос, у закриту групу — лише якщо дозволено. */
  static void tell(Context c, String kind, String title, String text, String say, String mesh) {
    boolean loud = kind.equals("red") || kind.equals("yel") && cfg(c).optBoolean("yelLoud"); note(c, kind.equals("info") ? 8901 : 8900, loud ? RED : kind.equals("yel") ? YEL : INF, title, text);
    MeshService.emit("window.alertEv&&alertEv(" + JSONObject.quote(kind) + "," + loud + "," + JSONObject.quote(title + ". " + text) + "," + JSONObject.quote(say) + ")", false);
    if (mesh != null && cfg(c).optBoolean("mesh")) mesh(c, mesh + (cfg(c).optBoolean("bell", true) && !kind.equals("end") ? "\u0007" : ""));
  }
  static void mesh(Context c, String t) {
    if (MeshService.ui != null) { MeshService.emit("window.alertMesh&&alertMesh(" + JSONObject.quote(t) + ")", false); return; }
    int m = MeshService.closed(c); MeshLink l = MeshService.link; if (m == 0 || l == null || !MeshService.up) return; l.send(textPkt(Integer.numberOfTrailingZeros(m), t, new Random().nextInt() | 1)); // лише канал зі своїм ключем
  }
  /** ToRadio з текстом у канал ch для всіх. */
  static byte[] textPkt(int ch, String t, int id) {
    byte[] x = t.getBytes(StandardCharsets.UTF_8); java.io.ByteArrayOutputStream d = new java.io.ByteArrayOutputStream(), p = new java.io.ByteArrayOutputStream(), o = new java.io.ByteArrayOutputStream();
    d.write(8); d.write(1); bin(d, 0x12, x); p.write(0x15); MeshService.le(p, 0xffffffffL); if (ch > 0) { p.write(0x18); p.write(ch); } bin(p, 0x22, d.toByteArray()); p.write(0x35); MeshService.le(p, id & 0xffffffffL); bin(o, 0x0a, p.toByteArray()); return o.toByteArray();
  }
  private static void bin(java.io.ByteArrayOutputStream o, int tag, byte[] b) { o.write(tag); int n = b.length; while (n > 127) { o.write(n & 127 | 128); n >>= 7; } o.write(n); o.write(b, 0, b.length); }
  /** Лист має влізти в один пакет: зайві назви відрізаємо, час і дзвінок лишаємо. */
  static String fit(String head, String names, String tail) { while ((head + names + tail).getBytes(StandardCharsets.UTF_8).length > 180 && names.length() > 2) names = names.substring(0, names.length() - 2).replaceAll("[ ,…]+$", "") + "…"; return head + names + tail; }

  /** Кілька районів за один раз складаємо в одне сповіщення. */
  class Ev implements AlertCore.Out {
    final List<String> red = new ArrayList<>(), yel = new ArrayList<>(), up = new ArrayList<>(), end = new ArrayList<>(), eas = new ArrayList<>(); long since;
    public void start(String n, boolean r, boolean h, long s) { (h ? up : r ? red : yel).add(n); if (since == 0 || s < since) since = s; }
    public void eased(String n) { eas.add(n); } public void end(String n, long s) { end.add(n); }
    public void lost(long ms) { tell(AlertService.this, "info", "⚠ Тривоги не надходять", "Немає зв'язку з Нептуном уже " + ms / 60000 + " хв. Стежте за офіційним застосунком і сиренами.", "Увага. Немає зв'язку, тривоги не надходять.", null); }
    public void back() { tell(AlertService.this, "info", "✅ Зв'язок є", "Знову стежу за тривогами.", "", null); }
    void send() {
      Context c = AlertService.this; List<String> r = new ArrayList<>(red); r.addAll(up); String a = String.join(", ", r), y = String.join(", ", yel), e = String.join(", ", end);
      if (!r.isEmpty()) tell(c, "red", "🔴 ПОВІТРЯНА ТРИВОГА", a + (up.isEmpty() ? ", з " + hm(since) : ". Рівень підвищено до червоного") + ". Пройдіть в укриття.", "Увага! Повітряна тривога. " + a, fit("🔴 ТРИВОГА: ", a, " " + hm(System.currentTimeMillis())));
      if (!yel.isEmpty()) tell(c, "yel", "🟡 Тривога, жовтий рівень", y + ", з " + hm(since) + ". Загроза дронів.", "Тривога, жовтий рівень. " + y, fit("🟡 ТРИВОГА: ", y, " " + hm(System.currentTimeMillis())));
      if (!eas.isEmpty()) tell(c, "info", "🟡 Рівень знижено до жовтого", String.join(", ", eas) + ". Тривога триває.", "", null);
      if (!end.isEmpty()) tell(c, "end", "🟢 Відбій тривоги", e + ", " + hm(System.currentTimeMillis()), "Відбій тривоги. " + e, fit("🟢 ВІДБІЙ: ", e, " " + hm(System.currentTimeMillis())));
    }
  }
  private void loop() {
    synchronized (core) { core.from = System.currentTimeMillis(); }
    while (th == Thread.currentThread()) {
      Ev ev = new Ev();
      try {
        HttpURLConnection h = (HttpURLConnection) new URL(API).openConnection(); h.setConnectTimeout(8000); h.setReadTimeout(8000); h.setRequestProperty("User-Agent", "RepeatersUA"); if (h.getResponseCode() != 200) throw new java.io.IOException("HTTP " + h.getResponseCode());
        java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream(); try (InputStream i = h.getInputStream()) { byte[] b = new byte[8192]; int n; while ((n = i.read(b)) > 0 && o.size() < 2000000) o.write(b, 0, n); }
        synchronized (core) { core.feed(new String(o.toByteArray(), StandardCharsets.UTF_8), System.currentTimeMillis(), ev); err = ""; sp(this).edit().putString("st", core.save()).apply(); }
      } catch (Exception e) { synchronized (core) { err = "" + e.getMessage(); core.fail(System.currentTimeMillis(), ev); } }
      if (th != Thread.currentThread()) return; ev.send(); status(); MeshService.emit("window.alertSt&&alertSt()", false);
      try { Thread.sleep(Math.max(10, cfg(this).optInt("sec", 15)) * 1000L); } catch (InterruptedException ignored) {}
    }
  }
  private String shown = "";
  private String line() { synchronized (core) { if (core.lost) return "⚠ Немає зв'язку з Нептуном"; if (core.on.isEmpty()) return core.okAt == 0 ? "Перевіряю…" : "🟢 У вибраних районах тривоги немає"; StringBuilder b = new StringBuilder(); for (AlertCore.Area a : core.areas) { AlertCore.On v = core.on.get(a.k); if (v != null) b.append(b.length() > 0 ? ", " : "").append(v.red ? "🔴 " : "🟡 ").append(a.n); } return b.toString(); } }
  private Notification run() { return nb(this, RUN).setContentTitle("Тривоги").setContentText(shown = line()).setSubText("Дані: neptun.in.ua").setOngoing(true).setOnlyAlertOnce(true).build(); }
  private void status() { if (live && !line().equals(shown)) try { getSystemService(NotificationManager.class).notify(4997, run()); } catch (Exception ignored) {} }

  @Override public int onStartCommand(Intent i, int f, int id) {
    try { if (Build.VERSION.SDK_INT >= 34) startForeground(4997, run(), 1 << 30); else startForeground(4997, run()); } catch (Exception e) { err = "телефон не дав запустити службу"; stopSelf(); return START_NOT_STICKY; }
    if (!want(this)) { stopSelf(); return START_NOT_STICKY; } if (live) return 1; live = true; // 1 = START_STICKY: система підніме службу знову
    synchronized (core) { try { core.on.clear(); core.load(sp(this).getString("st", "{}")); core.config(cfg(this).getJSONArray("areas")); } catch (Exception ignored) {} }
    if (Build.VERSION.SDK_INT > 0) try { wl = ((PowerManager) getSystemService(Context.POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "repeaters:alert"); wl.acquire(); } catch (Throwable ignored) {}
    th = new Thread(this::loop, "alerts"); th.setDaemon(true); th.start(); return 1;
  }
  @Override public void onDestroy() { live = false; Thread t = th; th = null; if (t != null) t.interrupt(); if (wl != null && wl.isHeld()) wl.release(); synchronized (core) { core.okAt = 0; core.lost = false; } super.onDestroy(); }
  @Override public IBinder onBind(Intent i) { return null; }

  /** Після перезавантаження телефона чи оновлення застосунку стежимо далі. */
  public static class Boot extends BroadcastReceiver { @Override public void onReceive(Context c, Intent i) { if (want(c)) begin(c); } }
}
