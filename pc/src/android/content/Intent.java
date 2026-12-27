package android.content;

import android.net.Uri;
import java.util.*;

public class Intent {
  public static final String ACTION_VIEW = "view", ACTION_SEND = "send", ACTION_DIAL = "dial", ACTION_GET_CONTENT = "get", CATEGORY_OPENABLE = "o", EXTRA_TEXT = "text", EXTRA_SUBJECT = "subject", EXTRA_STREAM = "stream", ACTION_BOOT_COMPLETED = "boot"; public static final int FLAG_GRANT_READ_URI_PERMISSION = 1, FLAG_ACTIVITY_NEW_TASK = 2, FLAG_ACTIVITY_SINGLE_TOP = 4, FLAG_ACTIVITY_CLEAR_TOP = 8;
  String a; Uri d; public Class<?> cls; final Map<String, Object> x = new HashMap<>();
  public Intent() {} public Intent(String a) { this.a = a; } public Intent(String a, Uri u) { this.a = a; d = u; } public Intent(Context c, Class<?> k) { cls = k; }
  public static Intent createChooser(Intent i, CharSequence t) { return i; } public String getAction() { return a; } public Intent setAction(String s) { a = s; return this; } public Uri getData() { return d; }
  public Intent addCategory(String s) { return this; } public Intent addFlags(int f) { return this; } public Intent setType(String s) { return this; } public Intent setPackage(String s) { return this; } public Intent setDataAndType(Uri u, String s) { d = u; return this; }
  @SuppressWarnings("unchecked") public <T> T getParcelableExtra(String k) { return (T) x.get(k); }
  public Intent putExtra(String k, Object v) { x.put(k, v); return this; } public String getStringExtra(String k) { Object v = x.get(k); return v == null ? null : v.toString(); } public boolean getBooleanExtra(String k, boolean d) { Object v = x.get(k); return v == null ? d : (Boolean) v; } public int getIntExtra(String k, int d) { Object v = x.get(k); return v == null ? d : (Integer) v; } public long getLongExtra(String k, long d) { Object v = x.get(k); return v == null ? d : (Long) v; } public ArrayList<String> getStringArrayListExtra(String k) { return null; } public Object get(String k) { return x.get(k); }
}
