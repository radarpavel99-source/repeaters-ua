package android.app;

import java.util.*;

public class AlarmManager {
  public static final int RTC_WAKEUP = 0; static final Map<String, TimerTask> t = new HashMap<>(); static final Timer tm = new Timer("alarm", true);
  public synchronized void cancel(PendingIntent p) { TimerTask x = t.remove(p.key); if (x != null) x.cancel(); }
  public synchronized void setExactAndAllowWhileIdle(int k, long at, PendingIntent p) { cancel(p); TimerTask x = new TimerTask() { @Override public void run() { p.fire(); } }; t.put(p.key, x); tm.schedule(x, new Date(at)); }
  public void setAndAllowWhileIdle(int k, long at, PendingIntent p) { setExactAndAllowWhileIdle(k, at, p); } public void setWindow(int k, long at, long w, PendingIntent p) { setExactAndAllowWhileIdle(k, at, p); }
  public boolean canScheduleExactAlarms() { return true; }
}
