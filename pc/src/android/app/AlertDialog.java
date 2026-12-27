package android.app;

import android.content.*;
import ua.ham.repeaters.pc.Host;

public class AlertDialog implements DialogInterface {
  public static class Builder {
    String t = "", m = "", y = "Гаразд", n = ""; DialogInterface.OnClickListener yc, nc; DialogInterface.OnDismissListener d;
    public Builder(Context c) {}
    public Builder setTitle(CharSequence s) { t = "" + s; return this; } public Builder setMessage(CharSequence s) { m = "" + s; return this; }
    public Builder setPositiveButton(CharSequence s, DialogInterface.OnClickListener c) { y = "" + s; yc = c; return this; } public Builder setNegativeButton(CharSequence s, DialogInterface.OnClickListener c) { n = "" + s; nc = c; return this; }
    public Builder setOnDismissListener(DialogInterface.OnDismissListener l) { d = l; return this; }
    public Builder setView(android.widget.EditText v) { return this; }
    public AlertDialog show() { AlertDialog a = new AlertDialog(); Host.ask(t, m, y, n, ok -> { DialogInterface.OnClickListener c = ok ? yc : nc; if (c != null) c.onClick(a, ok ? -1 : -2); if (d != null) d.onDismiss(a); }); return a; }
  }
}
