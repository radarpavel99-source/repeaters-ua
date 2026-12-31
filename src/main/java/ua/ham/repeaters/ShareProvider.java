// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Віддає файли з cache/share іншим застосункам (Google Диск, пошта) за тимчасовим дозволом. */
public class ShareProvider extends ContentProvider {
  static final String AUTH = "ua.ham.repeaters.share";
  static Uri uriFor(String name) { return Uri.parse("content://" + AUTH + "/" + Uri.encode(name)); }

  File fileOf(Uri u) throws FileNotFoundException {
    String n = u.getLastPathSegment();
    if (n == null || n.contains("/") || n.startsWith(".")) throw new FileNotFoundException();
    File f = new File(new File(getContext().getCacheDir(), "share"), n);
    if (!f.exists()) throw new FileNotFoundException();
    return f;
  }
  @Override public boolean onCreate() { return true; }
  @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
    return ParcelFileDescriptor.open(fileOf(u), ParcelFileDescriptor.MODE_READ_ONLY);
  }
  @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
    try {
      File f = fileOf(u);
      MatrixCursor c = new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
      c.addRow(new Object[]{f.getName(), f.length()});
      return c;
    } catch (Exception e) { return null; }
  }
  @Override public String getType(Uri u) { String n = u.getLastPathSegment(); return n != null && n.endsWith(".json") ? "application/json" : n != null && n.endsWith(".png") ? "image/png" : n != null && n.endsWith(".wav") ? "audio/wav" : n != null && n.endsWith(".webm") ? "audio/webm" : n != null && n.endsWith(".kml") ? "application/vnd.google-earth.kml+xml" : n != null && n.endsWith(".apk") ? "application/vnd.android.package-archive" : "application/octet-stream"; }
  @Override public Uri insert(Uri u, ContentValues v) { return null; }
  @Override public int delete(Uri u, String s, String[] a) { return 0; }
  @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
