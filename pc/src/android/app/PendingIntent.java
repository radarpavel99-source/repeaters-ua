package android.app;

import android.content.*;
import ua.ham.repeaters.pc.Host;

public class PendingIntent {
  public static final int FLAG_IMMUTABLE = 1, FLAG_MUTABLE = 2, FLAG_UPDATE_CURRENT = 4; public final Intent i; final Context c; public final char kind; final String key;
  PendingIntent(Context c, Intent i, char k, int rc) { this.c = c; this.i = i; kind = k; key = k + (i.cls == null ? i.getAction() : i.cls.getName()) + rc; }
  public static PendingIntent getBroadcast(Context c, int r, Intent i, int f) { return new PendingIntent(c, i, 'b', r); } public static PendingIntent getActivity(Context c, int r, Intent i, int f) { return new PendingIntent(c, i, 'a', r); } public static PendingIntent getService(Context c, int r, Intent i, int f) { return new PendingIntent(c, i, 's', r); }
  public void fire() { Host.ui(() -> { try { if (kind == 'b' && i.cls != null) ((BroadcastReceiver) i.cls.getDeclaredConstructor().newInstance()).onReceive(c, i); else if (kind == 'b') c.sendBroadcast(i); else if (kind == 's') c.startService(i); else Host.activity.intent(i); } catch (Exception e) { Host.log(e); } }); }
}
