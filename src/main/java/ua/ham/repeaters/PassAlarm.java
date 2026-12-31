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

/** Нагадування про прольоти супутників: список [{at, text}] рахує застосунок, тут — лише будильники й сповіщення. */
public class PassAlarm extends BroadcastReceiver {
  static final String CH = "passes";
  static final int MAX = 20;

  static PendingIntent pi(Context c, int k, String text) {
    Intent i = new Intent(c, PassAlarm.class).putExtra("k", k).putExtra("text", text);
    return PendingIntent.getBroadcast(c, 3000 + k, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
  }

  static void scheduleAll(Context c) {
    AlarmManager am = c.getSystemService(AlarmManager.class);
    for (int k = 0; k < MAX; k++) am.cancel(pi(c, k, ""));
    try {
      JSONArray a = new JSONArray(c.getSharedPreferences("pass", 0).getString("list", "[]"));
      for (int k = 0; k < a.length() && k < MAX; k++) {
        JSONObject r = a.getJSONObject(k);
        long at = r.getLong("at");
        if (at > System.currentTimeMillis()) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi(c, k, r.optString("text")));
      }
    } catch (Exception ignored) {}
  }

  @Override public void onReceive(Context c, Intent i) {
    if (Intent.ACTION_BOOT_COMPLETED.equals(i.getAction())) { scheduleAll(c); return; }
    if (Build.VERSION.SDK_INT >= 26)
      c.getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(CH, "Прольоти супутників", NotificationManager.IMPORTANCE_HIGH));
    PendingIntent open = PendingIntent.getActivity(c, 1, new Intent(c, MainActivity.class).putExtra("tab", "iss"), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    android.app.Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new android.app.Notification.Builder(c, CH) : new android.app.Notification.Builder(c);
    b.setSmallIcon(android.R.drawable.ic_menu_compass).setContentTitle("Проліт супутника").setContentText(i.getStringExtra("text"))
        .setStyle(new android.app.Notification.BigTextStyle().bigText(i.getStringExtra("text"))).setAutoCancel(true).setContentIntent(open);
    try { c.getSystemService(NotificationManager.class).notify(4000 + i.getIntExtra("k", 0), b.build()); } catch (SecurityException ignored) {}
  }
}
