package android.content;

import android.app.*;
import android.content.pm.PackageManager;
import android.os.*;
import java.io.File;
import java.io.InputStream;
import java.util.*;
import ua.ham.repeaters.pc.Host;

public class Context {
  public static final String USB_SERVICE = "usb", BLUETOOTH_SERVICE = "bt", DOWNLOAD_SERVICE = "dl", PRINT_SERVICE = "print", VIBRATOR_SERVICE = "vib", SENSOR_SERVICE = "sens", BATTERY_SERVICE = "bat", POWER_SERVICE = "pow", CAMERA_SERVICE = "cam", NOTIFICATION_SERVICE = "note", ALARM_SERVICE = "alarm", LOCATION_SERVICE = "loc"; public static final int RECEIVER_NOT_EXPORTED = 4, RECEIVER_EXPORTED = 2, MODE_PRIVATE = 0;
  static final Map<String, Object> S = new HashMap<>(); static final Map<String, SharedPreferences> P = new HashMap<>(); static final List<Object[]> R = new ArrayList<>();
  static { S.put("usb", new android.hardware.usb.UsbManager()); S.put("bt", new android.bluetooth.BluetoothManager()); S.put("dl", new DownloadManager()); S.put("print", new android.print.PrintManager()); S.put("vib", new Vibrator()); S.put("sens", new android.hardware.SensorManager()); S.put("bat", new BatteryManager()); S.put("pow", new PowerManager()); S.put("note", new NotificationManager()); S.put("alarm", new AlarmManager()); }
  public Object getSystemService(String n) { return S.get(n); } public <T> T getSystemService(Class<T> c) { for (Object o : S.values()) if (c.isInstance(o)) return c.cast(o); return null; }
  public Context getApplicationContext() { return Host.activity == null ? this : Host.activity; } public String getPackageName() { return "ua.ham.repeaters"; } public android.content.pm.ApplicationInfo getApplicationInfo() { return new android.content.pm.ApplicationInfo(); } public PackageManager getPackageManager() { return new PackageManager(); } public Looper getMainLooper() { return Looper.getMainLooper(); }
  public File getFilesDir() { return Host.dir("files"); } public File getExternalFilesDir(String t) { return Host.dir("ext"); } public File getCacheDir() { return Host.dir("cache"); }
  public android.content.res.AssetManager getAssets() { return new android.content.res.AssetManager(); } public ContentResolver getContentResolver() { return new ContentResolver(); }
  public SharedPreferences getSharedPreferences(String n, int m) { synchronized (P) { return P.computeIfAbsent(n, k -> new SharedPreferences(new File(Host.dir("prefs"), k + ".json"))); } }
  /** SMS з комп'ютера не надіслати, решту дозволів дає браузер. */
  public int checkSelfPermission(String p) { return p.contains("SMS") ? PackageManager.PERMISSION_DENIED : PackageManager.PERMISSION_GRANTED; }
  public Intent registerReceiver(BroadcastReceiver r, IntentFilter f) { synchronized (R) { R.add(new Object[]{r, f.a}); } return null; } public Intent registerReceiver(BroadcastReceiver r, IntentFilter f, int x) { return registerReceiver(r, f); } public void unregisterReceiver(BroadcastReceiver r) { synchronized (R) { R.removeIf(x -> x[0] == r); } }
  public void sendBroadcast(Intent i) { List<Object[]> l; synchronized (R) { l = new ArrayList<>(R); } for (Object[] x : l) if (x[1].equals(i.getAction())) Host.ui(() -> ((BroadcastReceiver) x[0]).onReceive(this, i)); }
  public void startActivity(Intent i) { Host.open(i); }
  public ComponentName startService(Intent i) { try { Service s; synchronized (Service.run) { s = Service.run.get(i.cls); if (s == null) Service.run.put(i.cls, s = (Service) i.cls.getDeclaredConstructor().newInstance()); } s.onStartCommand(i, 0, 1); } catch (ReflectiveOperationException e) { Host.log(e); } return null; } public ComponentName startForegroundService(Intent i) { return startService(i); }
  public boolean stopService(Intent i) { Service s; synchronized (Service.run) { s = Service.run.remove(i.cls); } if (s != null) s.onDestroy(); return s != null; }
}
