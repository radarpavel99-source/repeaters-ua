package android.app;

import android.content.*;
import android.os.Bundle;

/** Вікно програми: замість екрана телефона — сторінка в браузері. */
public class Activity extends Context {
  public static final int RESULT_OK = -1;
  Intent it = new Intent("main");
  protected void onCreate(Bundle b) {} protected void onResume() {} protected void onPause() {} protected void onDestroy() {} protected void onNewIntent(Intent i) {} protected void onActivityResult(int c, int r, Intent d) {}
  public void onBackPressed() {} public void onRequestPermissionsResult(int c, String[] p, int[] r) {}
  public void runOnUiThread(Runnable r) { ua.ham.repeaters.pc.Host.ui(r); }
  public Intent getIntent() { return it; } public void setContentView(Object v) {} public void finish() {}
  public android.view.Window getWindow() { return new android.view.Window(); }
  public void startActivityForResult(Intent i, int c) { throw new UnsupportedOperationException(); }
  public void requestPermissions(String[] p, int c) { int[] r = new int[p.length]; for (int i = 0; i < r.length; i++) r[i] = checkSelfPermission(p[i]); runOnUiThread(() -> onRequestPermissionsResult(c, p, r)); }
  public final void begin() { onCreate(null); onResume(); } public final void show(boolean v) { if (v) onResume(); else onPause(); } public final void end() { onPause(); onDestroy(); } public final void intent(Intent i) { onNewIntent(i); }
}
