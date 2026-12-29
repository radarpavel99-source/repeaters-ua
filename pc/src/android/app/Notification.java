package android.app;

import android.content.Context;

public class Notification {
  public static final int VISIBILITY_PRIVATE = 0; public static final String CATEGORY_ALARM = "alarm"; public String title = "", text = "", sub = ""; public String ch; public PendingIntent open; public boolean ongoing;
  public static class BigTextStyle { String t; public BigTextStyle bigText(CharSequence s) { t = "" + s; return this; } }
  public static class Action { public static class Builder { public Builder(Object icon, CharSequence t, PendingIntent p) {} public Action build() { return new Action(); } } }
  public static class Builder {
    final Notification n = new Notification(); public Builder(Context c, String ch) { n.ch = ch; } public Builder(Context c) {}
    public Builder setSmallIcon(int i) { return this; } public Builder setContentTitle(CharSequence s) { n.title = "" + s; return this; } public Builder setContentText(CharSequence s) { n.text = "" + s; return this; } public Builder setStyle(BigTextStyle s) { n.text = s.t; return this; } public Builder setSubText(CharSequence s) { n.sub = "" + s; return this; } public Builder setAutoCancel(boolean b) { return this; } public Builder setContentIntent(PendingIntent p) { n.open = p; return this; } public Builder setCategory(String s) { return this; } public Builder setOngoing(boolean b) { n.ongoing = b; return this; } public Builder setOnlyAlertOnce(boolean b) { return this; } public Builder setVisibility(int v) { return this; } public Builder addAction(Action a) { return this; } public Notification build() { return n; }
  }
}
