// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import android.app.*;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.LinkedList;
import static ua.ham.repeaters.Pb.*;

/** Тримає зв'язок із вузлом Meshtastic, коли застосунок згорнуто або закрито, і показує сповіщення про повідомлення. */
public class MeshService extends Service {
  static final String CH_RUN = "mesh_run", CH_MSG = "mesh_msg";
  static MeshLink link; static volatile MainActivity ui; static volatile boolean visible;
  static final LinkedList<String> pending = new LinkedList<>(); // пакети, що прийшли без відкритого застосунку
  static volatile String how = ""; static volatile boolean up; static long my; static final HashMap<Long, String> names = new HashMap<>();
  static int noteId = 5000, unread; static volatile boolean live; static long shown; static String last = "";
  static final MeshWatch watch = new MeshWatch(); static boolean wRead;
  private final android.os.Handler tm = new android.os.Handler(android.os.Looper.getMainLooper());
  private final Runnable beat = new Runnable() { public void run() { try { watch.tick(System.currentTimeMillis(), out(MeshService.this)); status(MeshService.this, false); } catch (Exception ignored) {} tm.postDelayed(this, 60000); } };

  /** Тривога: у застосунок (історія) і сповіщенням, якщо він не на екрані. */
  static MeshWatch.Out out(Context c) { return (n, t, x) -> { emit("meshAlarm(" + n + "," + org.json.JSONObject.quote(t) + "," + org.json.JSONObject.quote(x) + "," + System.currentTimeMillis() + ")", true); note(c, t, x); }; }
  static void watchCfg(Context c, String s) { if (s != null) c.getSharedPreferences("mesh", 0).edit().putString("watch", s).apply(); else if (wRead) return; else s = c.getSharedPreferences("mesh", 0).getString("watch", ""); wRead = true; watch.config(s); }
  static void feed(Context c, byte[] b) { try { watchCfg(c, null); watch.link(true, System.currentTimeMillis()); watch.feed(b, System.currentTimeMillis(), out(c)); status(c, false); } catch (Exception ignored) {} }
  static void linkState(Context c, boolean on) { watch.link(on, System.currentTimeMillis()); status(c, true); }
  /** Оновлює постійне сповіщення й рядок віджета, не частіше ніж раз на 30 с. */
  static synchronized void status(Context c, boolean now) {
    long t = System.currentTimeMillis(); if (!now && t - shown < 30000) return; String s = watch.up > 0 ? watch.status(t, unread) : ""; if (s.equals(last)) return; shown = t; last = s;
    c.getSharedPreferences("widget", 0).edit().putString("d", s.isEmpty() ? "" : "🕸 " + s).apply(); RepeaterWidget.updateAll(c);
    if (live && !s.isEmpty()) try { c.getSystemService(NotificationManager.class).notify(4999, run(c, s)); } catch (Exception ignored) {}
  }
  static Notification run(Context c, String s) {
    PendingIntent off = PendingIntent.getService(c, 78, new Intent(c, MeshService.class).setAction("stop"), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    return nb(c, CH_RUN).setSmallIcon(android.R.drawable.stat_sys_data_bluetooth).setContentTitle("Meshtastic на зв'язку").setContentText(s.isEmpty() ? "Повідомлення приходитимуть і при згорнутому застосунку" : s).setOngoing(true).setOnlyAlertOnce(true).setContentIntent(open(c))
        .addAction(new Notification.Action.Builder(null, "Відключити", off).build()).build();
  }

  static synchronized MeshLink link(Context c) {
    if (link == null) {
      final Context app = c.getApplicationContext();
      link = new MeshLink(app, new MeshLink.Cb() {
        public void pkt(byte[] b) { peek(app, b); feed(app, b); emit("meshPkt(\"" + android.util.Base64.encodeToString(b, android.util.Base64.NO_WRAP) + "\")", true); }
        public void state(int st, String m) { if (st == 1) { how = m; up = true; if (ui == null) link.send(new byte[]{0x18, 1}); } else if (st != 2) up = false; if (st == 0) end(app); if (st == 0 || st == 1) linkState(app, st == 1); emit("meshState(" + st + "," + org.json.JSONObject.quote(m) + ")", false); }
        public void found(String a, String n, int r) { emit("meshFound(" + org.json.JSONObject.quote(a) + "," + org.json.JSONObject.quote(n) + "," + r + ")", false); }
      });
    }
    return link;
  }
  static void emit(String js, boolean keep) {
    MainActivity u = ui;
    if (u != null) u.js(js);
    else if (keep) synchronized (pending) { pending.add(js); if (pending.size() > 1000) pending.removeFirst(); }
  }
  static boolean bg(Context c) { return c.getSharedPreferences("mesh", 0).getBoolean("bg", true); }
  /** Біти каналів зі своїм ключем: про решту не сповіщаємо. */
  static int closed(Context c) { return c.getSharedPreferences("mesh", 0).getInt("closed", 0); }
  static void begin(Context c) {
    if (!bg(c)) return;
    try { Intent i = new Intent(c, MeshService.class); if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i); } catch (Exception ignored) {}
  }
  static void end(Context c) { try { c.stopService(new Intent(c, MeshService.class)); } catch (Exception ignored) {} }

  /** Рівень сигналу для сповіщення: ті самі 7 поділок і слова, що й у чаті. */
  static String sig(Context c, long rssi, float snr, boolean hasSnr) {
    if (rssi == 0 && !hasSnr) return ""; float m = hasSnr ? snr - c.getSharedPreferences("mesh", 0).getInt("lim", -175) / 10f : 99; int l = rssi != 0 && rssi >= -60 ? 4 : m < 4 ? 0 : m < 9 || rssi != 0 && rssi < -118 ? 1 : m < 16 || rssi != 0 && rssi < -95 ? 2 : 3;
    int k = l == 0 ? 1 : l == 1 ? 2 : l == 2 ? (rssi != 0 && rssi >= -105 ? 4 : 3) : l == 3 ? (rssi != 0 && rssi >= -78 ? 6 : 5) : 7; String[] w = {"на межі · дуже далеко", "слабкий · далеко", "середній · не дуже далеко", "сильний · близько", "дуже сильний · зовсім поруч"}; return "📶 " + k + "/7 · " + w[l] + (rssi != 0 ? " · −" + Math.abs(rssi) + " дБм" : "");
  }
  /** Дотик до сповіщення відкриває саме цю розмову. */
  static PendingIntent open(Context c, String key) { return PendingIntent.getActivity(c, talkId(key), new Intent(c, MainActivity.class).putExtra("tab", "mesh").putExtra("chat", key).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); }
  static PendingIntent open(Context c) { return PendingIntent.getActivity(c, 77, new Intent(c, MainActivity.class).putExtra("tab", "mesh").addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); }
  static Notification.Builder nb(Context c, String ch) {
    if (Build.VERSION.SDK_INT < 26) return new Notification.Builder(c);
    NotificationManager nm = c.getSystemService(NotificationManager.class);
    nm.createNotificationChannel(new NotificationChannel(CH_RUN, "Зв'язок із Meshtastic", NotificationManager.IMPORTANCE_LOW));
    nm.createNotificationChannel(new NotificationChannel(CH_MSG, "Повідомлення Meshtastic", NotificationManager.IMPORTANCE_HIGH));
    return new Notification.Builder(c, ch);
  }
  static void note(Context c, String title, String text) {
    if (visible) return;
    try {
      Notification n = nb(c, CH_MSG).setSmallIcon(android.R.drawable.stat_notify_chat).setContentTitle(title).setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text)).setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true).setContentIntent(open(c)).build();
      c.getSystemService(NotificationManager.class).notify(noteId = 5000 + (noteId - 4999) % 20, n);
    } catch (Exception ignored) {}
  }

  // ---------- сповіщення про лист: текст видно одразу, листи однієї розмови складаються разом ----------
  /** Розмова, відкрита на екрані: «d» + вузол або «c» + канал. Про неї не сповіщаємо, про решту — навіть коли застосунок відкрито. */
  static volatile String seen = "";
  static final HashMap<String, LinkedList<String>> talk = new HashMap<>(); static final HashMap<String, Long> heardT = new HashMap<>();
  static int talkId(String key) { return 6000 + (key.hashCode() & 0xffff); }
  /** Імена, які людина дала вузлам у телефоні: {"номер": "ім'я"}. */
  static org.json.JSONObject alias;
  static synchronized void aliases(Context c, String j) { c.getSharedPreferences("mesh", 0).edit().putString("alias", j).apply(); alias = null; }
  static synchronized String who(Context c, long n) {
    try { if (alias == null) alias = new org.json.JSONObject(c.getSharedPreferences("mesh", 0).getString("alias", "{}")); String a = alias.optString(Long.toString(n), ""); if (!a.isEmpty()) return a; } catch (Exception e) { alias = new org.json.JSONObject(); }
    return names.containsKey(n) ? names.get(n) : String.format("!%08x", n);
  }
  static synchronized void msg(Context c, String key, String title, String text, String sig) {
    long t = System.currentTimeMillis(); String k = key + title + text; Long was = heardT.put(k, t); if (heardT.size() > 200) { heardT.clear(); heardT.put(k, t); }
    if (was != null && text.length() > 6 && t - was < 600000) return; // повтор, бо відправник не почув підтвердження
    if (visible && key.equals(seen)) return;
    LinkedList<String> l = talk.get(key); if (l == null) talk.put(key, l = new LinkedList<>()); l.add(key.startsWith("c") ? title + ": " + text : text); if (l.size() > 7) l.removeFirst();
    StringBuilder b = new StringBuilder(); for (String x : l) b.append(b.length() > 0 ? "\n" : "").append(x);
    try {
      Notification.Builder nb = nb(c, CH_MSG); if (sig != null && !sig.isEmpty()) nb.setSubText(sig); Notification n = nb.setSmallIcon(android.R.drawable.stat_notify_chat).setContentTitle(l.size() > 1 ? title + " · " + l.size() : title).setContentText(text).setStyle(new Notification.BigTextStyle().bigText(b.toString())).setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true).setContentIntent(open(c, key)).build();
      c.getSystemService(NotificationManager.class).notify(talkId(key), n);
    } catch (Exception ignored) {}
  }
  static synchronized void seen(Context c, String key) { seen = key; if (!key.isEmpty() && talk.remove(key) != null) try { c.getSystemService(NotificationManager.class).cancel(talkId(key)); } catch (Exception ignored) {} }
  /** Чи дозволено телефоном показувати наші сповіщення. */
  static boolean canNote(Context c) {
    try { nb(c, CH_MSG); NotificationManager m = c.getSystemService(NotificationManager.class); if (!m.areNotificationsEnabled()) return false; return Build.VERSION.SDK_INT < 26 || m.getNotificationChannel(CH_MSG).getImportance() != NotificationManager.IMPORTANCE_NONE; } catch (Exception e) { return true; }
  }

  /** Номери вже показаних листів: повтор тієї самої спроби вдруге не показуємо. */
  static final java.util.LinkedHashSet<String> firsts = new java.util.LinkedHashSet<>();
  static synchronized boolean first(String k) { boolean n = firsts.add(k); if (firsts.size() > 300) firsts.remove(firsts.iterator().next()); return n; }
  /** Застосунок закрито: «доставлено» каже сама служба. Шифрується ключем отримувача, від групи не залежить. */
  static byte[] gotPkt(long to, long id, int rnd) {
    java.io.ByteArrayOutputStream p = new java.io.ByteArrayOutputStream(); p.write(0x15); le(p, to); byte[] d = {0x08, (byte) 0x80, 0x02, 0x12, 7, 68, 76, 49, (byte) id, (byte) (id >> 8), (byte) (id >> 16), (byte) (id >> 24)}; p.write(0x22); p.write(d.length); p.write(d, 0, d.length); p.write(0x35); le(p, rnd); p.write(0x50); p.write(1); p.write(0x88); p.write(1); p.write(1);
    java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream(); byte[] b = p.toByteArray(); o.write(0x0a); o.write(b.length); o.write(b, 0, b.length); return o.toByteArray();
  }
  /** AdminMessage.set_time_only самій платі: після перезапуску вона не знає, котра година. */
  static byte[] timePkt(long to, long sec, long id) {
    java.io.ByteArrayOutputStream p = new java.io.ByteArrayOutputStream(); p.write(0x15); le(p, to); p.write(0x22); p.write(10); p.write(8); p.write(6); p.write(0x12); p.write(6); p.write(0xdd); p.write(2); le(p, sec); p.write(0x35); le(p, id); p.write(0x50); p.write(1);
    java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream(); o.write(0x0a); o.write(p.size()); o.write(p.toByteArray(), 0, p.size()); return o.toByteArray();
  }
  static void le(java.io.ByteArrayOutputStream o, long v) { for (int i = 0; i < 4; i++) o.write((int) (v >> 8 * i) & 255); }
  static void got(long to, long id) { final MeshLink l = link; if (l == null) return; new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> l.send(gotPkt(to, id, new java.util.Random().nextInt() | 1)), 1500); }

  // ---------- мінімальний розбір FromRadio: лише імена й тексти ----------
  static void peek(Context c, byte[] u) {
    try {
      F f = new F(); int[] p = {0};
      while (walk(u, p, u.length, f) > 0) {
        if (f.t != 2) continue;
        int[] q = {f.a}; int e = f.b; F g = new F();
        if (f.n == 3) { while (walk(u, q, e, g) > 0) if (g.n == 1) my = g.v; final MeshLink l = link; if (ui == null && l != null && my != 0) new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> l.send(timePkt(my, System.currentTimeMillis() / 1000, new java.util.Random().nextInt() | 1)), 3000); }
        else if (f.n == 4) { long num = 0; String nm = null; while (walk(u, q, e, g) > 0) { if (g.n == 1) num = g.v; if (g.n == 2 && g.t == 2) nm = longName(u, g.a, g.b); } if (nm != null) names.put(num, nm); }
        else if (f.n == 2) {
          long from = 0, to = 0, ch = 0, id = 0, rs = 0, hs = -1, hl = 0; float sn = 0; boolean pki = false, mq = false, hn = false; int da = -1, db = 0; while (walk(u, q, e, g) > 0) { if (g.n == 1) from = g.v; if (g.n == 2) to = g.v; if (g.n == 6) id = g.v; if (g.n == 3 && g.t == 0) ch = g.v; if (g.n == 14) mq = g.v != 0; if (g.n == 12) rs = (int) g.v; if (g.n == 15) hs = g.v; if (g.n == 9) hl = g.v; if (g.n == 8) { sn = Float.intBitsToFloat((int) g.v); hn = true; } if (g.n == 17) pki = g.v != 0; if (g.n == 4 && g.t == 2) { da = g.a; db = g.b; } }
          if (da < 0) continue;
          int[] d = {da}; long port = 0; boolean emo = false; long src = 0; int xa = 0, xb = 0; while (walk(u, d, db, g) > 0) { if (g.n == 1) port = g.v; if (g.n == 8) emo = g.v != 0; if (g.n == 5) src = g.v; if (g.n == 2 && g.t == 2) { xa = g.a; xb = g.b; } }
          if (port == 4) { String nm = longName(u, xa, xb); if (nm != null) names.put(from, nm); }
          if ((port == 1 || port == 8 || port == 10) && from != my && !mq && (pki || to == my || ch < 8 && (closed(c) >> ch & 1) == 1)) { // лише закриті канали й не з MQTT
            String who = who(c, from); if (port == 8) { int[] w = {xa}; String nm = ""; long ex = 0; while (walk(u, w, xb, g) > 0) { if (g.n == 6 && g.t == 2) nm = new String(u, g.a, g.b - g.a, StandardCharsets.UTF_8); if (g.n == 4) ex = g.v; } if (ex != 1) note(c, "📍 " + who, "Мітка на карті: " + nm); }
            else { boolean again = src != 0 && !first(from + "/" + src); if (src == 0) first(from + "/" + id); if (src != 0 && id != 0 && ui == null && pki && to == my) got(from, id); if (again) continue; if (ui == null) unread++; String x = new String(u, xa, xb - xa, StandardCharsets.UTF_8); if (port == 10) x = sensor(x); else x = x.replace("\u0007", ""); msg(c, to == my ? "d" + from : "c" + ch, "🕸 " + who + (to == my ? "" : " (група)"), emo ? "Реакція: " + x : x, hs > hl ? "🔁 через ретранслятор" : sig(c, rs, sn, hn)); } }
        }
      }
    } catch (Exception ignored) {}
  }
  /** Те саме, що X.senMsg у застосунку: «Двері detected» → зрозумілий текст. */
  static String sensor(String t) {
    t = t.replace("\u0007", "").trim(); if (t.endsWith(" detected")) return "🚨 " + t.substring(0, t.length() - 9) + ": спрацював датчик";
    if (t.endsWith(" state: 1") || t.endsWith(" state: 0")) return "ℹ " + t.substring(0, t.length() - 9) + (t.endsWith("1") ? ": спрацював" : ": спокійно"); return "🚨 " + t;
  }
  static String longName(byte[] u, int a, int b) { F g = new F(); int[] p = {a}; while (walk(u, p, b, g) > 0) if (g.n == 2 && g.t == 2) return new String(u, g.a, g.b - g.a, StandardCharsets.UTF_8); return null; }

  @Override public int onStartCommand(Intent i, int fl, int id) {
    if (i != null && "stop".equals(i.getAction())) { if (link != null) link.stop(); MainActivity u = ui; if (u != null) u.meshOff(); stopSelf(); return START_NOT_STICKY; }
    Notification n = run(this, last); live = true; tm.removeCallbacks(beat); tm.postDelayed(beat, 60000);
    try { if (Build.VERSION.SDK_INT >= 29) startForeground(4999, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE); else startForeground(4999, n); } catch (Exception e) { stopSelf(); }
    return START_NOT_STICKY;
  }
  @Override public void onDestroy() { live = false; tm.removeCallbacks(beat); super.onDestroy(); }
  @Override public IBinder onBind(Intent i) { return null; }
}
