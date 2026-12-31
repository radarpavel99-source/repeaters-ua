// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

/** Повертає зв'язок із приймачем SDR, якщо він пропав. Усі виклики — з головного потоку. */
class SdrKeep {
  /** find: 0 — приймача немає, 1 — немає дозволу, 2 — готовий. name — ім'я USB-пристрою: після перепідключення воно інше. */
  interface Env { int find(); String name(); void ask(); void connect(boolean hard); void say(int s, String m); void later(int ms); long now(); }
  static final int WAIT = 20 * 60000; // стільки чекаємо, доки приймач з'явиться знову
  final Env e; boolean want, net, had, busy, up; int tries, drops; long lostAt, upAt, dropAt; String asked = "", last = "", why = "";
  SdrKeep(Env e) { this.e = e; }

  void start(boolean net) { want = true; this.net = net; had = busy = up = false; tries = drops = 0; asked = last = why = ""; lostAt = e.now(); if (!net && e.find() == 0) { want = false; e.say(0, ""); return; } tick(); }
  void stop() { want = busy = up = false; }
  void up() { busy = false; if (!want) return; had = up = true; upAt = e.now(); asked = ""; }
  void granted(boolean ok) { if (!want || busy || up) return; if (ok) tick(); else { want = false; e.say(0, "Доступ до приймача не надано. Натисніть кнопку ще раз і дозвольте."); } }
  /** Приймач щойно вставили. */
  void plugged() { if (want && !up && !busy && !net) { tries = 0; tick(); } }

  void lost(String m) {
    if (!want) return; long t = e.now(); why = m; busy = false;
    if (up) { up = false; lostAt = t; if (t - upAt > 15000) tries = 0; drops = t - dropAt < 180000 ? drops + 1 : 1; dropAt = t; }
    if (!had && (net || tries >= 4)) { want = false; e.say(0, m); return; }
    e.say(3, text()); e.later(tries < 2 ? 700 : tries < 5 ? 2500 : 8000);
  }
  String text() {
    if (!had) return "Приймач не запустився, пробую ще раз…";
    if (net) return "Зв'язок із комп'ютером пропав. Відновлюю…";
    return "Зв'язок пропав. " + (tries >= 5 ? "Витягніть приймач і вставте знову: далі під'єднаюся сам." : "Відновлюю…") + (drops >= 3 ? " Обриви часті: приймачу бракує живлення або хитається роз'єм. Допоможе OTG-хаб із живленням чи інший перехідник." : "");
  }
  void tick() {
    if (!want || busy || up) return; if (e.now() - lostAt > WAIT) { want = false; e.say(0, "Зв'язок не відновився. " + why); return; }
    if (net) { tries++; busy = true; e.connect(false); return; }
    int f = e.find(); if (f == 0) { e.say(3, had ? "Приймач зник. Чекаю, доки він з'явиться знову…" + (e.now() - lostAt > 6000 ? " Перевірте перехідник або вставте приймач ще раз." : "") : "Чекаю на приймач…"); e.later(1000); return; }
    String n = e.name(); if (!n.equals(last)) { last = n; tries = 0; }
    if (f == 1) { if (!n.equals(asked)) { asked = n; e.say(3, "Дозвольте доступ до приймача"); e.ask(); } e.later(1500); return; }
    tries++; busy = true; e.connect(tries > 1);
  }
}
