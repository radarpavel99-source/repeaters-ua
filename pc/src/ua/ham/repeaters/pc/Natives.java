// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters.pc;

import java.io.*;
import java.lang.reflect.Field;
import java.nio.file.*;
import java.util.Arrays;

/**
 * Бібліотеки COM-портів і USB беремо зі сталої теки: поруч із програмою або в її даних.
 * Самі вони щоразу розпаковуються в тимчасову теку Windows, а це насторожує антивіруси.
 */
public class Natives {
  static final boolean WIN = System.getProperty("os.name").startsWith("Windows");
  static File bundled() { String e = System.getProperty("jpackage.app-path"); return e == null ? null : new File(new File(new File(e).getParentFile(), "app"), "native"); }
  /** Файл поруч із програмою, якщо він той самий, що в jar; інакше копія в теці даних. */
  static File get(String res) throws IOException {
    byte[] b; try (InputStream i = Natives.class.getResourceAsStream(res)) { if (i == null) throw new FileNotFoundException(res); b = i.readAllBytes(); }
    String n = res.substring(res.lastIndexOf('/') + 1); File d = bundled(), f = d == null ? null : new File(d, n); if (f != null && same(f, b)) return f;
    f = new File(Host.dir("native"), n); if (!same(f, b)) { Path t = new File(f.getPath() + ".part").toPath(); Files.write(t, b); Files.move(t, f.toPath(), StandardCopyOption.REPLACE_EXISTING); } return f;
  }
  static boolean same(File f, byte[] b) { try { return f.length() == b.length && Arrays.equals(Files.readAllBytes(f.toPath()), b); } catch (IOException e) { return false; } }
  /** Не вийшло — бібліотеки завантажать себе самі, як раніше. */
  public static void serial() { if (!x64()) return; try { File f = get(WIN ? "/Windows/x86_64/jSerialComm.dll" : "/Linux/x86_64/libjSerialComm.so"); System.setProperty("jSerialComm.library.path", f.getParent()); Host.log("com " + f); } catch (Exception e) { Host.log(e); } }
  public static void usb() { if (!x64()) return; try { File f = get(WIN ? "/org/usb4java/win32-x86-64/libusb4java.dll" : "/org/usb4java/linux-x86-64/libusb4java.so"); Field l = org.usb4java.Loader.class.getDeclaredField("loaded"); l.setAccessible(true); if (l.getBoolean(null)) return; System.load(f.getPath()); l.setBoolean(null, true); Host.log("usb " + f); } catch (Exception | LinkageError e) { Host.log(e); } }
  static boolean x64() { String a = System.getProperty("os.arch"); return a.equals("amd64") || a.equals("x86_64"); }
}
