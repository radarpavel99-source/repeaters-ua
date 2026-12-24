package android.content;

import android.net.Uri;
import java.io.*;
import ua.ham.repeaters.pc.Host;

/** Файли для людини — у «Завантаження» або «Зображення/Репітери». */
public class ContentResolver {
  public Uri insert(Uri u, ContentValues v) { File d = Host.userDir(u.toString().contains("images") ? "Pictures" : "Downloads"); d.mkdirs(); String n = v.m.get("_display_name").replaceAll("[\\\\/:*?\"<>|]", "_"); File f = new File(d, n); int q = n.lastIndexOf('.'), k = 1; while (f.exists()) f = new File(d, (q < 0 ? n : n.substring(0, q)) + " (" + k++ + ")" + (q < 0 ? "" : n.substring(q))); return Uri.parse(f.toURI().toString()); }
  public OutputStream openOutputStream(Uri u) throws IOException { return new FileOutputStream(new File(java.net.URI.create(u.toString()))); }
}
