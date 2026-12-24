package android.app;

import ua.ham.repeaters.pc.Host;

public class NotificationManager { public static final int IMPORTANCE_LOW = 2, IMPORTANCE_HIGH = 4; public void createNotificationChannel(NotificationChannel c) {} public boolean areNotificationsEnabled() { return true; } public void notify(int id, Notification n) { if (!n.ongoing) Host.note(id, n); } public void cancel(int id) {} }
