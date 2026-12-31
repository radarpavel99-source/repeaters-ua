// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters.pc;

import javax.sound.sampled.*;

/** Звук тривоги самої програми: лунає і тоді, коли вікно закрите. */
public class Siren {
  private static volatile Thread now;
  public static void play(String ch) {
    if (ch == null || !ch.startsWith("alert_") || ch.equals("alert_run")) return; boolean red = ch.equals("alert_red"), inf = ch.equals("alert_inf");
    Thread t = new Thread(() -> { int R = 22050; AudioFormat f = new AudioFormat(R, 16, 1, true, false);
      try (SourceDataLine l = AudioSystem.getSourceDataLine(f)) { l.open(f, R / 2); l.start(); double ph = 0, len = red ? 12 : inf ? .7 : 4; byte[] b = new byte[2048]; for (int n = 0; n < len * R && now == Thread.currentThread(); ) { for (int i = 0; i < 1024; i++, n++) { double s = (double) n / R, k = s % 2, hz = inf ? 660 : k < 1 ? 420 + 480 * k : 900 - 480 * (k - 1), a = Math.min(1, Math.min(s * 40, Math.max(0, len - s) * 40)) * (red ? .7 : .25); ph += hz / R; double w = Math.sin(2 * Math.PI * ph); if (red) w = Math.tanh(3 * w); int v = (int) (w * a * 32000); b[2 * i] = (byte) v; b[2 * i + 1] = (byte) (v >> 8); } l.write(b, 0, b.length); } l.drain(); } catch (Exception | IllegalAccessError e) { Host.log("звук тривоги: " + e.getMessage()); } }, "siren"); t.setDaemon(true); now = t; t.start();
  }
}
