// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import java.io.File;
import java.io.RandomAccessFile;

/** Запис звуку SDR у WAV, 48 кГц моно. Паузи не пишемо: звук надходить лише з відкритим шумодавом. */
class SdrRec {
  final File dir; RandomAccessFile f; File cur; long n; static final long MAX = 48000L * 3600; // година
  SdrRec(File d) { dir = d; }
  static void le(byte[] b, int o, long v, int k) { for (int i = 0; i < k; i++) b[o + i] = (byte) (v >> 8 * i); }
  static byte[] head(long samples) { byte[] h = new byte[44]; System.arraycopy("RIFF....WAVEfmt ".getBytes(), 0, h, 0, 16); le(h, 4, 36 + samples * 2, 4); le(h, 16, 16, 4); le(h, 20, 1, 2); le(h, 22, 1, 2); le(h, 24, 48000, 4); le(h, 28, 96000, 4); le(h, 32, 2, 2); le(h, 34, 16, 2); System.arraycopy("data".getBytes(), 0, h, 36, 4); le(h, 40, samples * 2, 4); return h; }
  synchronized void start(double freq, String mode) { stop(); try { dir.mkdirs(); cur = new File(dir, "sdr_" + new java.text.SimpleDateFormat("yyyyMMdd_HHmmss", java.util.Locale.US).format(new java.util.Date()) + "_" + Math.round(freq / 1000) + "_" + mode + ".wav"); f = new RandomAccessFile(cur, "rw"); f.setLength(0); f.write(head(0)); n = 0; } catch (Exception e) { f = null; } }
  synchronized void put(short[] a, int k) { if (f == null) return; byte[] b = new byte[2 * k]; for (int i = 0; i < k; i++) { b[2 * i] = (byte) a[i]; b[2 * i + 1] = (byte) (a[i] >> 8); } try { f.write(b); n += k; if (n > MAX) stop(); } catch (Exception e) { stop(); } }
  /** Ім'я файла або порожньо, якщо записалося менш ніж пів секунди. */
  synchronized String stop() { if (f == null) return ""; try { f.seek(0); f.write(head(n)); } catch (Exception ignored) {} try { f.close(); } catch (Exception ignored) {} f = null; if (n < 24000) { cur.delete(); return ""; } return cur.getName(); }
  /** Найстаріші записи автозапису стираємо, коли всі разом більші за 300 МБ. */
  synchronized void trim() { File[] l = dir.listFiles(); if (l == null) return; java.util.Arrays.sort(l, (a, b) -> b.getName().compareTo(a.getName())); long s = 0; for (File x : l) { s += x.length(); if (s > 300L << 20 && !x.equals(cur)) x.delete(); } }
}
