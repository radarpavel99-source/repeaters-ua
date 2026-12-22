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

/** Тримає зв'язок із вузлом Meshtastic, коли застосунок згорнуто або закрито, і показує сповіщення про повідомлення. */
public class MeshService extends Service {
  static final String CH_RUN = "mesh_run", CH_MSG = "mesh_msg";
  static MeshLink link; static volatile MainActivity ui; static volatile boolean visible;
  static final LinkedList<String> pending = new LinkedList<>(); // пакети, що прийшли без відкритого застосунку
  static volatile String how = ""; static volatile boolean up; static long my; static final HashMap<Long, String> names = new HashMap<>();
  static int noteId = 5000;

  static synchronized MeshLink link(Context c) {
    if (link == null) {
      final Context app = c.getApplicationContext();
      link = new MeshLink(app, new MeshLink.Cb() {
        public void pkt(byte[] b) { peek(app, b); emit("meshPkt(\"" + android.util.Base64.encodeToString(b, android.util.Base64.NO_WRAP) + "\")", true); }
        public void state(int st, String m) { if (st == 1) { how = m; up = true; if (ui == null) link.send(new byte[]{0x18, 1}); } else if (st != 2) up = false; if (st == 0) end(app); emit("meshState(" + st + "," + org.json.JSONObject.quote(m) + ")", false); }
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

  // ---------- мінімальний розбір FromRadio: лише імена й тексти ----------
  static final class F { int n, t, a, b; long v; }
  static int walk(byte[] u, int[] p, int end, F f) {
    if (p[0] >= end) return 0;
    long k = vint(u, p, end); f.n = (int) (k >>> 3); f.t = (int) (k & 7);
    if (f.t == 0) f.v = vint(u, p, end);
    else if (f.t == 2) { int l = (int) vint(u, p, end); f.a = p[0]; f.b = p[0] + l; if (l < 0 || f.b > end) return 0; p[0] = f.b; }
    else if (f.t == 5) { if (p[0] + 4 > end) return 0; f.v = (u[p[0]] & 255L) | (u[p[0] + 1] & 255L) << 8 | (u[p[0] + 2] & 255L) << 16 | (u[p[0] + 3] & 255L) << 24; p[0] += 4; }
    else if (f.t == 1) p[0] += 8; else return 0;
    return 1;
  }
  static long vint(byte[] u, int[] p, int end) { long r = 0; int s = 0; while (p[0] < end) { int b = u[p[0]++]; r |= (b & 127L) << s; if (b >= 0) break; s += 7; } return r; }
  static void peek(Context c, byte[] u) {
    try {
      F f = new F(); int[] p = {0};
      while (walk(u, p, u.length, f) > 0) {
        if (f.t != 2) continue;
        int[] q = {f.a}; int e = f.b; F g = new F();
        if (f.n == 3) { while (walk(u, q, e, g) > 0) if (g.n == 1) my = g.v; }
        else if (f.n == 4) { long num = 0; String nm = null; while (walk(u, q, e, g) > 0) { if (g.n == 1) num = g.v; if (g.n == 2 && g.t == 2) nm = longName(u, g.a, g.b); } if (nm != null) names.put(num, nm); }
        else if (f.n == 2) {
          long from = 0, to = 0, ch = 0; boolean pki = false, mq = false; int da = -1, db = 0; while (walk(u, q, e, g) > 0) { if (g.n == 1) from = g.v; if (g.n == 2) to = g.v; if (g.n == 3 && g.t == 0) ch = g.v; if (g.n == 14) mq = g.v != 0; if (g.n == 17) pki = g.v != 0; if (g.n == 4 && g.t == 2) { da = g.a; db = g.b; } }
          if (da < 0) continue;
          int[] d = {da}; long port = 0; String txt = ""; int xa = 0, xb = 0; while (walk(u, d, db, g) > 0) { if (g.n == 1) port = g.v; if (g.n == 2 && g.t == 2) { xa = g.a; xb = g.b; } }
          if (port == 4) { String nm = longName(u, xa, xb); if (nm != null) names.put(from, nm); }
          if (port == 1 && from != my && !mq && (pki || ch < 8 && (closed(c) >> ch & 1) == 1)) { // лише закриті канали й не з MQTT
            String who = names.containsKey(from) ? names.get(from) : String.format("!%08x", from); note(c, "🕸 " + who + (to == my ? " (особисто)" : ""), new String(u, xa, xb - xa, StandardCharsets.UTF_8)); }
        }
      }
    } catch (Exception ignored) {}
  }
  static String longName(byte[] u, int a, int b) { F g = new F(); int[] p = {a}; while (walk(u, p, b, g) > 0) if (g.n == 2 && g.t == 2) return new String(u, g.a, g.b - g.a, StandardCharsets.UTF_8); return null; }

  @Override public int onStartCommand(Intent i, int fl, int id) {
    if (i != null && "stop".equals(i.getAction())) { if (link != null) link.stop(); MainActivity u = ui; if (u != null) u.meshOff(); stopSelf(); return START_NOT_STICKY; }
    PendingIntent off = PendingIntent.getService(this, 78, new Intent(this, MeshService.class).setAction("stop"), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    Notification n = nb(this, CH_RUN).setSmallIcon(android.R.drawable.stat_sys_data_bluetooth).setContentTitle("Meshtastic на зв'язку").setContentText("Повідомлення приходитимуть і при згорнутому застосунку").setOngoing(true).setContentIntent(open(this))
        .addAction(new Notification.Action.Builder(null, "Відключити", off).build()).build();
    try { if (Build.VERSION.SDK_INT >= 29) startForeground(4999, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE); else startForeground(4999, n); } catch (Exception e) { stopSelf(); }
    return START_NOT_STICKY;
  }
  @Override public IBinder onBind(Intent i) { return null; }
}
