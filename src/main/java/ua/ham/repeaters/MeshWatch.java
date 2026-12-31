// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import java.util.HashMap;
import java.util.Map;

/** Стеження за вузлами: зник зі зв'язку, розряджається, вийшов за межі зони. Без Android, щоб можна було перевірити окремо. */
final class MeshWatch {
  static final class N { long heard; int bat = -1; double la, lo, blur; boolean pos, sil, low, out; }
  static final class C { String name; int sil, bat; double la, lo, km; }
  interface Out { void alarm(long n, String title, String text); }
  final Map<Long, N> nodes = new HashMap<>(); final Map<Long, C> cfg = new HashMap<>();
  long my, up;

  /** Рядки «вузол|хв тиші|% заряду|широта|довгота|км|назва»; 0 — не стежити. */
  synchronized void config(String s) {
    cfg.clear();
    for (String l : s.split("\n")) {
      String[] p = l.split("\\|", 7); if (p.length < 7) continue;
      try { C c = new C(); c.sil = Integer.parseInt(p[1]); c.bat = Integer.parseInt(p[2]); c.la = Double.parseDouble(p[3]); c.lo = Double.parseDouble(p[4]); c.km = Double.parseDouble(p[5]); c.name = p[6]; cfg.put(Long.parseLong(p[0]), c); } catch (NumberFormatException ignored) {}
    }
    for (Map.Entry<Long, N> e : nodes.entrySet()) { C c = cfg.get(e.getKey()); N n = e.getValue(); if (c == null || c.sil == 0) n.sil = false; if (c == null || c.bat == 0) n.low = false; if (c == null || c.km == 0) n.out = false; }
  }
  /** Поки власний вузол відключено, про тишу інших судити не можна: відлік починається від підключення. */
  synchronized void link(boolean on, long now) { if (!on) up = 0; else if (up == 0) up = now; }
  private N node(long n) { N x = nodes.get(n); if (x == null) nodes.put(n, x = new N()); return x; }

  synchronized void feed(byte[] u, long now, Out o) {
    Pb.F f = new Pb.F(), g = new Pb.F(); int[] p = {0};
    while (Pb.walk(u, p, u.length, f) > 0) {
      if (f.t != 2) continue; int[] q = {f.a};
      if (f.n == 3) { long was = my; while (Pb.walk(u, q, f.b, g) > 0) if (g.n == 1) my = g.v; if (was != 0 && was != my) for (N n : nodes.values()) n.heard = 0; } // інша плата: почуте попередньою не рахуємо
      else if (f.n == 4) { // запис зі списку вузлів
        long num = 0, t = 0; int bat = -1; while (Pb.walk(u, q, f.b, g) > 0) { if (g.n == 1) num = g.v; else if (g.n == 5) t = g.v * 1000; else if (g.n == 6 && g.t == 2) { int[] d = {g.a}; Pb.F h = new Pb.F(); while (Pb.walk(u, d, g.b, h) > 0) if (h.n == 1 && h.t == 0) bat = (int) h.v; } }
        if (num != 0) { N n = node(num); if (t <= now && t > n.heard) n.heard = t; if (n.bat < 0) n.bat = bat; }
      } else if (f.n == 2) packet(u, f.a, f.b, now, o);
    }
    tick(now, o);
  }
  private void packet(byte[] u, int a, int b, long now, Out o) {
    Pb.F g = new Pb.F(); int[] q = {a}; long from = 0; boolean mq = false; int da = -1, db = 0;
    while (Pb.walk(u, q, b, g) > 0) { if (g.n == 1) from = g.v; else if (g.n == 14) mq = g.v != 0; else if (g.n == 4 && g.t == 2) { da = g.a; db = g.b; } }
    if (from == 0 || mq) return; N n = node(from); n.heard = now; C c = cfg.get(from);
    if (n.sil) { n.sil = false; if (c != null) o.alarm(from, "✅ " + c.name, "Знову на зв'язку"); }
    if (da < 0) return; int[] d = {da}; long port = 0; int xa = 0, xb = 0;
    while (Pb.walk(u, d, db, g) > 0) { if (g.n == 1 && g.t == 0) port = g.v; else if (g.n == 2 && g.t == 2) { xa = g.a; xb = g.b; } }
    if (port == 67) { int[] x = {xa}; while (Pb.walk(u, x, xb, g) > 0) if (g.n == 2 && g.t == 2) { int[] m = {g.a}; int e = g.b; Pb.F h = new Pb.F(); while (Pb.walk(u, m, e, h) > 0) if (h.n == 1 && h.t == 0) n.bat = (int) h.v; } }
    else if (port == 3) {
      int[] x = {xa}; int la = 0, lo = 0, pb = 0; while (Pb.walk(u, x, xb, g) > 0) { if (g.n == 1) la = (int) g.v; else if (g.n == 2) lo = (int) g.v; else if (g.n == 23) pb = (int) g.v; }
      if (la != 0 || lo != 0) { n.pos = true; n.la = la / 1e7; n.lo = lo / 1e7; n.blur = pb > 0 && pb < 32 ? 23.3 * Math.pow(2, 10 - pb) : 0; }
    }
  }
  synchronized void tick(long now, Out o) {
    for (Map.Entry<Long, C> e : cfg.entrySet()) {
      C c = e.getValue(); N n = node(e.getKey());
      if (c.sil > 0 && up > 0 && !n.sil) { long base = Math.max(n.heard, up); if (now - base > c.sil * 60000L) { n.sil = true; o.alarm(e.getKey(), "📵 " + c.name, "Не чути вже " + span(now - (n.heard > 0 ? n.heard : up))); } }
      if (c.bat > 0 && n.bat >= 0) { if (!n.low && n.bat <= c.bat) { n.low = true; o.alarm(e.getKey(), "🪫 " + c.name, "Заряд " + n.bat + "%"); } else if (n.low && n.bat > c.bat + 9) n.low = false; }
      if (c.km > 0 && n.pos) {
        double d = km(c.la, c.lo, n.la, n.lo);
        if (!n.out && d - n.blur > c.km * 1.05) { n.out = true; o.alarm(e.getKey(), "🚧 " + c.name, "Вийшов за межі зони: " + dist(d) + " від центру"); }
        else if (n.out && d + n.blur < c.km * .95) { n.out = false; o.alarm(e.getKey(), "🏠 " + c.name, "Повернувся в зону"); }
      }
    }
  }
  /** Рядок стану для сповіщення й віджета. */
  synchronized String status(long now, int unread) {
    int k = 0; for (Map.Entry<Long, N> e : nodes.entrySet()) if (e.getKey() != my && now - e.getValue().heard < 900000L) k++;
    N m = nodes.get(my); String b = m == null || m.bat < 0 ? "" : m.bat > 100 ? "🔌 живлення · " : "🔋 " + m.bat + "% · ";
    return b + "інших у мережі " + k + (unread > 0 ? " · непрочитаних " + unread : "");
  }
  static String span(long ms) { long m = Math.max(1, ms / 60000); return m < 60 ? m + " хв" : m < 2880 ? m / 60 + " год" + (m % 60 > 0 && m < 600 ? " " + m % 60 + " хв" : "") : m / 1440 + " дн."; }
  static String dist(double d) { return d < 1 ? Math.round(d * 1000) + " м" : String.format(java.util.Locale.ROOT, "%.1f", d).replace('.', ',') + " км"; }
  static double km(double a, double b, double c, double d) { double t = Math.PI / 180, x = Math.sin((c - a) * t / 2), y = Math.sin((d - b) * t / 2); return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a * t) * Math.cos(c * t) * y * y)); }
}
