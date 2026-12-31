// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import org.json.JSONObject;

/**
 * Таймер «на зв'язку». Конфігурація (JSON): on, phone, deadline (мс), lat, lon, call, text.
 * Якщо до deadline ви не натиснули «Я на зв'язку», надсилається SMS довіреній людині.
 */
public class CheckIn extends BroadcastReceiver {
  static PendingIntent pi(Context c) {
    return PendingIntent.getBroadcast(c, 77, new Intent(c, CheckIn.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
  }

  static void schedule(Context c) {
    AlarmManager am = c.getSystemService(AlarmManager.class);
    am.cancel(pi(c));
    try {
      JSONObject j = new JSONObject(c.getSharedPreferences("checkin", 0).getString("cfg", "{}"));
      if (!j.optBoolean("on")) return;
      long at = j.getLong("deadline");
      am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, Math.max(at, System.currentTimeMillis() + 5000), pi(c));
    } catch (Exception ignored) {}
  }

  @Override public void onReceive(Context c, Intent i) {
    try {
      JSONObject j = new JSONObject(c.getSharedPreferences("checkin", 0).getString("cfg", "{}"));
      if (!j.optBoolean("on") || System.currentTimeMillis() < j.getLong("deadline") - 60000) { schedule(c); return; }
      String msg = "Не вийшов на зв'язок вчасно. " + j.optString("call") + " " + j.optString("text")
          + " Останнє місце: " + j.optDouble("lat") + "," + j.optDouble("lon")
          + " https://www.openstreetmap.org/?mlat=" + j.optDouble("lat") + "&mlon=" + j.optDouble("lon");
      android.telephony.SmsManager sm = c.getSystemService(android.telephony.SmsManager.class);
      if (sm == null) sm = android.telephony.SmsManager.getDefault();
      sm.sendMultipartTextMessage(j.getString("phone"), null, sm.divideMessage(msg), null, null);
      j.put("on", false).put("sent", System.currentTimeMillis());
      c.getSharedPreferences("checkin", 0).edit().putString("cfg", j.toString()).apply();
    } catch (Exception ignored) {}
  }
}
