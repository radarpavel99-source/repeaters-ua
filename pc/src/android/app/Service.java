package android.app;

import android.content.*;
import android.os.IBinder;

public class Service extends Context {
  public static final int START_NOT_STICKY = 2; public static final java.util.Map<Class<?>, Service> run = new java.util.HashMap<>();
  public int onStartCommand(Intent i, int f, int id) { return 2; } public void onDestroy() {} public IBinder onBind(Intent i) { return null; }
  public void stopSelf() { if (run.remove(getClass()) != null) onDestroy(); } public void startForeground(int id, Notification n) {} public void startForeground(int id, Notification n, int t) {}
}
