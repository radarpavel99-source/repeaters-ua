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
import java.util.Calendar;

/** Щотижневі нагадування про сеанси в ефірі. Без точних будильників: Android може зсунути сповіщення на кілька хвилин. */
public class Reminders extends BroadcastReceiver {
  static final String CH = "sessions";

  static void createChannel(Context c) {
    if (Build.VERSION.SDK_INT >= 26)
      c.getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(CH, "Сеанси в ефірі", NotificationManager.IMPORTANCE_HIGH));
  }

  static PendingIntent pi(Context c, int id, String text) {
    Intent i = new Intent(c, Reminders.class).putExtra("id", id).putExtra("text", text);
    return PendingIntent.getBroadcast(c, 1000 + id, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
  }

  static void scheduleAll(Context c) {
    AlarmManager am = c.getSystemService(AlarmManager.class);
    for (int id = 0; id < 50; id++) am.cancel(pi(c, id, ""));
    try {
      JSONArray a = new JSONArray(c.getSharedPreferences("rem", 0).getString("list", "[]"));
      for (int k = 0; k < a.length() && k < 50; k++) {
        JSONObject r = a.getJSONObject(k);
        if (!r.optBoolean("on", true)) continue;
        Calendar t = Calendar.getInstance();
        int dow = r.getInt("dow"); // 1 = понеділок … 7 = неділя
        int target = dow == 7 ? Calendar.SUNDAY : dow + 1;
        t.set(Calendar.DAY_OF_WEEK, target);
        t.set(Calendar.HOUR_OF_DAY, r.getInt("h")); t.set(Calendar.MINUTE, r.getInt("m")); t.set(Calendar.SECOND, 0);
        long at = t.getTimeInMillis() - r.optInt("before", 10) * 60000L;
        while (at <= System.currentTimeMillis()) at += 7L * 86400000L;
        am.setWindow(AlarmManager.RTC_WAKEUP, at, 5 * 60000L, pi(c, k, r.optString("text")));
      }
    } catch (Exception ignored) {}
  }

  @Override public void onReceive(Context c, Intent i) {
    if (Intent.ACTION_BOOT_COMPLETED.equals(i.getAction())) { scheduleAll(c); return; }
    createChannel(c);
    PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
    android.app.Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new android.app.Notification.Builder(c, CH) : new android.app.Notification.Builder(c);
    b.setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle("Сеанс в ефірі").setContentText(i.getStringExtra("text"))
        .setAutoCancel(true).setContentIntent(open);
    try { c.getSystemService(NotificationManager.class).notify(2000 + i.getIntExtra("id", 0), b.build()); } catch (SecurityException ignored) {}
    scheduleAll(c);
  }
}
