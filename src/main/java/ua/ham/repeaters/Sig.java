// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import android.content.Context;
import android.content.pm.PackageManager;
import android.content.pm.Signature;

/** Чи підписано програму ключем розробника: перероблену копію підписують іншим. */
final class Sig {
  private static final String DEV = "526bab8f370bc7c588962f39721ce2b0ea0b768a1ffafcd428bc4551aa8a10b1";
  /** 1 — справжня, 0 — перепідписана, -1 — перевірити не вдалося. */
  @SuppressWarnings("deprecation") static int check(Context c) {
    try {
      Signature[] s = c.getPackageManager().getPackageInfo(c.getPackageName(), PackageManager.GET_SIGNATURES).signatures; if (s == null || s.length == 0) return -1;
      StringBuilder b = new StringBuilder(); for (byte x : java.security.MessageDigest.getInstance("SHA-256").digest(s[0].toByteArray())) b.append(String.format("%02x", x));
      return s.length == 1 && DEV.equals(b.toString()) ? 1 : 0;
    } catch (Exception e) { return -1; }
  }
}
