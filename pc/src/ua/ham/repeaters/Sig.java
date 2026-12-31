// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

/** Версія для ПК: той самий відбиток підпису, але з самого jar. */
final class Sig {
  private static final String DEV = "526bab8f370bc7c588962f39721ce2b0ea0b768a1ffafcd428bc4551aa8a10b1";
  static int check(android.content.Context c) {
    try {
      java.security.CodeSource s = Sig.class.getProtectionDomain().getCodeSource(); java.security.cert.Certificate[] a = s == null ? null : s.getCertificates(); if (a == null || a.length == 0) return 0;
      StringBuilder b = new StringBuilder(); for (byte x : java.security.MessageDigest.getInstance("SHA-256").digest(a[0].getEncoded())) b.append(String.format("%02x", x)); return DEV.equals(b.toString()) ? 1 : 0;
    } catch (Exception e) { return -1; }
  }
}
