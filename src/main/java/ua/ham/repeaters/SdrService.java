// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import android.app.*;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.*;

/** Поки приймач SDR увімкнено, не дає телефону приспати застосунок і обірвати USB. */
public class SdrService extends Service {
  static final String CH = "sdr_run"; private PowerManager.WakeLock wl;
  static void begin(Context c) { try { Intent i = new Intent(c, SdrService.class); if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i); } catch (Exception ignored) {} }
  static void end(Context c) { try { c.stopService(new Intent(c, SdrService.class)); } catch (Exception ignored) {} }
  @Override public int onStartCommand(Intent i, int fl, int id) {
    if (i != null && "stop".equals(i.getAction())) { MainActivity m = MainActivity.live; if (m != null) m.sdrOff(); stopSelf(); return START_NOT_STICKY; }
    try {
      if (Build.VERSION.SDK_INT >= 26) getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(CH, "Приймач SDR", NotificationManager.IMPORTANCE_LOW));
      PendingIntent open = PendingIntent.getActivity(this, 81, new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT), off = PendingIntent.getService(this, 82, new Intent(this, SdrService.class).setAction("stop"), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
      Notification n = (Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this)).setSmallIcon(android.R.drawable.stat_sys_headset).setContentTitle("Приймач SDR працює").setContentText("Також коли застосунок згорнуто").setOngoing(true).setOnlyAlertOnce(true).setContentIntent(open).addAction(new Notification.Action.Builder(null, "Відключити", off).build()).build();
      if (Build.VERSION.SDK_INT >= 29) startForeground(4998, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE); else startForeground(4998, n);
      if (wl == null) { wl = ((PowerManager) getSystemService(Context.POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "repeaters:sdr"); wl.acquire(12 * 3600000L); }
    } catch (Exception e) { stopSelf(); }
    return START_NOT_STICKY;
  }
  @Override public void onDestroy() { if (wl != null && wl.isHeld()) wl.release(); wl = null; super.onDestroy(); }
  @Override public IBinder onBind(Intent i) { return null; }
}
