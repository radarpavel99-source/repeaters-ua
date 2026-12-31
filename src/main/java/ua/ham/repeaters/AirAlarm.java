// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Будильник ефіру: [{id, at, text}] рахує застосунок. У призначений час, якщо застосунок відкритий, він одразу виконує завдання
 * (налаштування приймача, запис); якщо ні — сповіщення, торкання якого відкриває застосунок і запускає те саме.
 */
public class AirAlarm extends BroadcastReceiver {
  static final String CH = "air";
  static final int MAX = 60;
  static volatile String pending = "";

  static PendingIntent open(Context c, int k, String id) {
    return PendingIntent.getActivity(c, 6000 + k, new Intent(c, MainActivity.class).putExtra("air", id).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
  }
  static PendingIntent pi(Context c, int k, String id, String text) {
    Intent i = new Intent(c, AirAlarm.class).putExtra("k", k).putExtra("id", id).putExtra("text", text);
    return PendingIntent.getBroadcast(c, 5000 + k, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
  }
  static boolean exact(Context c) { return Build.VERSION.SDK_INT < 31 || c.getSystemService(AlarmManager.class).canScheduleExactAlarms(); }

  static void scheduleAll(Context c) {
    AlarmManager am = c.getSystemService(AlarmManager.class);
    for (int k = 0; k < MAX; k++) am.cancel(pi(c, k, "", ""));
    try {
      JSONArray a = new JSONArray(c.getSharedPreferences("air", 0).getString("list", "[]"));
      for (int k = 0; k < a.length() && k < MAX; k++) {
        JSONObject r = a.getJSONObject(k); long at = r.getLong("at"); if (at <= System.currentTimeMillis()) continue;
        PendingIntent p = pi(c, k, r.optString("id"), r.optString("text"));
        if (exact(c)) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p); else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
      }
    } catch (Exception ignored) {}
  }

  @Override public void onReceive(Context c, Intent i) {
    if (Intent.ACTION_BOOT_COMPLETED.equals(i.getAction())) { scheduleAll(c); return; }
    String id = i.getStringExtra("id"); int k = i.getIntExtra("k", 0);
    MainActivity m = MainActivity.live;
    if (m != null && MeshService.visible) { m.js("airFire(" + JSONObject.quote(id) + ")"); return; }
    pending = id;
    NotificationManager nm = c.getSystemService(NotificationManager.class);
    if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(new NotificationChannel(CH, "Будильник ефіру", NotificationManager.IMPORTANCE_HIGH));
    android.app.Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new android.app.Notification.Builder(c, CH) : new android.app.Notification.Builder(c);
    b.setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle("Час в ефір").setContentText(i.getStringExtra("text"))
        .setStyle(new android.app.Notification.BigTextStyle().bigText(i.getStringExtra("text") + "\nТоркніться, щоб почати"))
        .setAutoCancel(true).setCategory(android.app.Notification.CATEGORY_ALARM).setContentIntent(open(c, k, id));
    try { nm.notify(7000 + k, b.build()); } catch (SecurityException ignored) {}
  }
}
