// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters.pc;

import java.io.*;
import java.net.*;
import java.nio.file.*;
import java.security.MessageDigest;
import java.security.cert.Certificate;
import java.util.*;
import java.util.jar.*;

/** Запускає найновішу завантажену версію. Якщо вона двічі поспіль не відкрилася, прибирає її й повертається до попередньої. */
public class Boot {
  /** Відбиток ключа, яким підписано і APK, і оновлення для ПК. */
  static final String CERT = "526bab8f370bc7c588962f39721ce2b0ea0b768a1ffafcd428bc4551aa8a10b1";
  static File app() { return Host.dir("app"); } static File mark() { return new File(app(), "try.txt"); }
  static int[] ver(String s) { String[] p = s.replaceAll("[^0-9.]", "").split("\\."); int[] v = new int[3]; for (int i = 0; i < 3 && i < p.length; i++) try { v[i] = Integer.parseInt(p[i]); } catch (NumberFormatException ignored) {} return v; }
  static boolean newer(String a, String b) { int c = Arrays.compare(ver(a), ver(b)); return c > 0; }
  /** Кожен файл у jar має бути підписаний саме нашим ключем. Повертає версію або null. */
  static String check(File f) {
    try (JarFile j = new JarFile(f, true)) {
      byte[] b = new byte[65536]; String v = null; int n = 0; for (Enumeration<JarEntry> e = j.entries(); e.hasMoreElements(); ) {
        JarEntry x = e.nextElement(); if (x.isDirectory()) continue; String nm = x.getName(); ByteArrayOutputStream o = nm.equals("version.txt") ? new ByteArrayOutputStream() : null; try (InputStream i = j.getInputStream(x)) { int k; while ((k = i.read(b)) > 0) if (o != null) o.write(b, 0, k); }
        if (nm.matches("META-INF/([^/]+\\.(SF|RSA|DSA|EC)|MANIFEST\\.MF)")) continue; Certificate[] c = x.getCertificates(); if (c == null || c.length == 0) return null; StringBuilder s = new StringBuilder(); for (byte q : MessageDigest.getInstance("SHA-256").digest(c[0].getEncoded())) s.append(String.format("%02x", q & 255)); if (!s.toString().equals(CERT)) return null; n++; if (o != null) v = o.toString("UTF-8").trim();
      } return n > 0 ? v : null;
    } catch (Exception | Error e) { Host.log(e); return null; }
  }
  static File best() { File r = null; String v = Host.version(); File[] l = app().listFiles((d, n) -> n.matches("repeaters-[0-9.]+\\.jar")); if (l != null) for (File f : l) { String n = f.getName().substring(10, f.getName().length() - 4); if (!newer(n, v)) continue; String c = check(f); if (c == null || !c.equals(n)) { Host.log("відкинуто " + f); f.delete(); continue; } r = f; v = n; } if (l != null) for (File f : l) if (!f.equals(r) && !newer(f.getName().substring(10, f.getName().length() - 4), Host.version())) f.delete(); return r; }
  static void good() { mark().delete(); }
  public static void main(String[] z) throws Exception {
    File f = System.getProperty("repeaters.builtin") != null ? null : best(); if (f == null) { Host.main(z); return; }
    int k = 0; try { String[] s = new String(Files.readAllBytes(mark().toPath())).split(" "); if (s[0].equals(f.getName())) k = Integer.parseInt(s[1]); } catch (Exception ignored) {} if (k >= 2) { Host.log("версія " + f.getName() + " не запускається, повертаюся до попередньої"); Files.write(new File(app(), "bad.txt").toPath(), f.getName().getBytes()); f.delete(); mark().delete(); main(z); return; }
    Files.write(mark().toPath(), (f.getName() + " " + (k + 1)).getBytes()); URLClassLoader c = new URLClassLoader(new URL[]{f.toURI().toURL()}, ClassLoader.getPlatformClassLoader()); Thread.currentThread().setContextClassLoader(c);
    try { c.loadClass("ua.ham.repeaters.pc.Host").getMethod("main", String[].class).invoke(null, (Object) z); } catch (java.lang.reflect.InvocationTargetException e) { Host.log(e.getCause()); main(z); }
  }
}
