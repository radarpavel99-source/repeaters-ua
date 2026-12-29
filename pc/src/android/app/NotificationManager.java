package android.app;

import ua.ham.repeaters.pc.Host;

public class NotificationManager { public static final int IMPORTANCE_NONE = 0, IMPORTANCE_LOW = 2, IMPORTANCE_HIGH = 4; public void createNotificationChannel(NotificationChannel c) {} public NotificationChannel getNotificationChannel(String i) { return new NotificationChannel(i, i, 4); } public boolean areNotificationsEnabled() { return true; } public void notify(int id, Notification n) { if (!n.ongoing) { ua.ham.repeaters.pc.Siren.play(n.ch); Host.note(id, n); } else ua.ham.repeaters.pc.Tray.tip(n.text); } public void cancel(int id) {} }
