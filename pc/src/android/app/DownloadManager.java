package android.app;

import android.content.Context;
import android.net.Uri;

/** На ПК оновлення завантажує ua.ham.repeaters.pc.Update. */
public class DownloadManager {
  public static final String ACTION_DOWNLOAD_COMPLETE = "dl", EXTRA_DOWNLOAD_ID = "id";
  public static class Request { public static final int VISIBILITY_VISIBLE = 0; public Request(Uri u) {} public Request setTitle(CharSequence s) { return this; } public Request setMimeType(String s) { return this; } public Request setDestinationInExternalFilesDir(Context c, String a, String b) { return this; } public Request setNotificationVisibility(int v) { return this; } }
  public long enqueue(Request r) { throw new UnsupportedOperationException(); } public Uri getUriForDownloadedFile(long i) { return null; }
}
