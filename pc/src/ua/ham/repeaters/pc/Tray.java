// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters.pc;

import java.awt.*;
import java.awt.event.*;
import java.util.*;
import java.util.List;
import java.util.regex.*;
import javax.swing.*;

/** Значок біля годинника і невеликі спливаючі повідомлення в кутку екрана. */
public class Tray {
  static volatile TrayIcon icon; static final List<JWindow> open = new ArrayList<>(); static final Color BG = new Color(0x1A2328), FG = new Color(0xE6EEF0), DIM = new Color(0x9FB4B9), OFF = new Color(0x3A4A52);
  static boolean gui() { try { return !GraphicsEnvironment.isHeadless(); } catch (Throwable e) { return false; } }
  static android.content.SharedPreferences pref() { return Host.activity.getSharedPreferences("pc", 0); }
  static boolean on(String k) { return pref().getBoolean(k, true); }
  /** Чи лишатися працювати, коли вікно закрито. Без значка не можна: програму було б нічим закрити. */
  static boolean stay() { return (icon != null || Boolean.getBoolean("repeaters.bg")) && on("bg"); }
  static void start() {
    if (!gui()) return; try {
      if (!SystemTray.isSupported()) return; PopupMenu m = new PopupMenu(); MenuItem a = new MenuItem("Відкрити «Репітери»"), z = new MenuItem("Вийти"); a.addActionListener(e -> Host.openWin(null)); z.addActionListener(e -> new Thread(Host::stop).start()); m.add(a); m.addSeparator();
      m.add(check("bg", "Працювати у фоні, коли вікно закрито")); m.add(check("pop", "Спливаючі повідомлення")); m.add(check("snd", "Звук повідомлень")); m.addSeparator(); m.add(z);
      TrayIcon t = new TrayIcon(Toolkit.getDefaultToolkit().createImage(Host.res("/icon.png")), "Репітери", m); t.setImageAutoSize(true); t.addActionListener(e -> Host.openWin(null)); t.addMouseListener(new MouseAdapter() { @Override public void mouseClicked(MouseEvent e) { if (e.getButton() == MouseEvent.BUTTON1 && e.getClickCount() == 1) Host.openWin(null); } }); SystemTray.getSystemTray().add(t); icon = t; Host.log("значок біля годинника є");
    } catch (Throwable e) { Host.log(e); }
  }
  static CheckboxMenuItem check(String k, String t) { CheckboxMenuItem c = new CheckboxMenuItem(t, on(k)); c.addItemListener(e -> pref().edit().putBoolean(k, c.getState()).apply()); return c; }
  /** Підказка над значком: заряд плати й скільки нод у мережі. */
  public static void tip(String s) { TrayIcon t = icon; if (t != null) { String x = "Репітери\n" + s.replaceAll("[\\x{1F000}-\\x{1FFFF}\\x{2600}-\\x{27BF}\\x{FE0F}]", "").trim(); t.setToolTip(x.length() > 120 ? x.substring(0, 120) : x); } }

  static String plain(String s) { return s.replaceAll("[\\x{1F000}-\\x{1FFFF}\\x{2600}-\\x{27BF}\\x{FE0F}]", "").trim(); }
  static String cut(String s, FontMetrics f, int w) { if (f.stringWidth(s) <= w) return s; while (!s.isEmpty() && f.stringWidth(s + "…") > w) s = s.substring(0, s.offsetByCodePoints(s.length(), -1)); return s + "…"; }
  static List<String> wrap(String t, FontMetrics f, int w, int max) {
    List<String> o = new ArrayList<>(); for (String p : t.split("\n")) { String c = ""; for (String x : p.split(" ")) { String n = c.isEmpty() ? x : c + " " + x; if (f.stringWidth(n) > w && !c.isEmpty()) { o.add(c); c = x; } else c = n; } o.add(cut(c, f, w)); }
    if (o.size() > max) { o = new ArrayList<>(o.subList(0, max)); o.set(max - 1, cut(o.get(max - 1) + "…", f, w)); } return o;
  }
  /** Показує віконце. false — показати нема де, хай покаже сторінка. */
  static boolean pop(String title, String text, String sig, Runnable click) {
    if (!gui()) return false; if (!on("pop")) return true; if (on("snd")) try { Toolkit.getDefaultToolkit().beep(); } catch (Throwable ignored) {}
    SwingUtilities.invokeLater(() -> { try { show(plain(title), plain(text), sig == null ? "" : sig, click); } catch (Throwable e) { Host.log(e); } }); return true;
  }
  static void show(String title, String text, String sig, Runnable click) {
    Matcher q = Pattern.compile("(\\d)/7(?: · )?(.*)").matcher(sig); int n = q.find() ? Integer.parseInt(q.group(1)) : 0; String st = n > 0 ? q.group(2) : plain(sig); Color sc = new Color(n < 2 ? 0xFF7A6B : n < 3 ? 0xF2A65A : n < 5 ? 0xF2C15A : 0x3DDC84);
    Font b = new Font(Font.DIALOG, Font.BOLD, 14), r = new Font(Font.DIALOG, Font.PLAIN, 14), s = new Font(Font.DIALOG, Font.PLAIN, 12); int W = 340; JWindow w = new JWindow(); FontMetrics fr = w.getFontMetrics(r); List<String> L = wrap(text, fr, W - 32, 4); int H = 44 + L.size() * 19 + (sig.isEmpty() ? 0 : 22);
    long[] die = {System.currentTimeMillis() + 10000}; boolean[] over = {false}; JPanel p = new JPanel() { @Override protected void paintComponent(Graphics g0) {
      Graphics2D g = (Graphics2D) g0; g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON); g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON); g.setColor(BG); g.fillRect(0, 0, getWidth(), getHeight()); g.setColor(new Color(0x5FD3B4)); g.fillRect(0, 0, 4, getHeight()); g.setColor(new Color(0x3B5A63)); g.drawRect(0, 0, getWidth() - 1, getHeight() - 1);
      g.setFont(b); g.setColor(FG); g.drawString(cut(title, g.getFontMetrics(), W - 56), 16, 25); g.setColor(DIM); g.drawString("×", W - 24, 24); g.setFont(r); g.setColor(FG); int y = 47; for (String l : L) { g.drawString(l, 16, y); y += 19; }
      if (!sig.isEmpty()) { int x = 16; if (n > 0) { for (int i = 0; i < 7; i++) { g.setColor(i < n ? sc : OFF); int h = 3 + i * 2; g.fillRect(x, y + 1 - h, 3, h); x += 5; } x += 4; } g.setFont(s); g.setColor(n > 0 ? sc : DIM); g.drawString(cut(st, g.getFontMetrics(), W - x - 12), x, y); }
    } };
    p.setPreferredSize(new Dimension(W, H)); p.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR)); p.addMouseListener(new MouseAdapter() { @Override public void mouseEntered(MouseEvent e) { over[0] = true; } @Override public void mouseExited(MouseEvent e) { over[0] = false; die[0] = System.currentTimeMillis() + 4000; } @Override public void mousePressed(MouseEvent e) { shut(w); if (!(e.getX() > W - 34 && e.getY() < 34) && click != null) click.run(); } });
    w.setContentPane(p); w.setFocusableWindowState(false); w.setAlwaysOnTop(true); w.pack(); w.setName("pop"); open.add(w); while (open.size() > 4) shut(open.get(0)); lay(); w.setVisible(true);
    javax.swing.Timer t = new javax.swing.Timer(500, null); t.addActionListener(e -> { if (!w.isDisplayable()) t.stop(); else if (!over[0] && System.currentTimeMillis() > die[0]) { t.stop(); shut(w); } }); t.start();
  }
  static void shut(JWindow w) { open.remove(w); w.dispose(); lay(); }
  /** Нове — найнижче, старіші піднімаються. */
  static void lay() { Rectangle r = GraphicsEnvironment.getLocalGraphicsEnvironment().getMaximumWindowBounds(); int y = r.y + r.height - 12; for (int i = open.size() - 1; i >= 0; i--) { JWindow w = open.get(i); y -= w.getHeight(); w.setLocation(r.x + r.width - w.getWidth() - 12, y); y -= 8; } }
}
