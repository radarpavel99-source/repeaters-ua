// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import android.annotation.SuppressLint;
import android.bluetooth.BluetoothDevice;
import android.os.Handler;
import java.util.function.BooleanSupplier;

/** Спарювання з платою: чекаємо, доки людина введе PIN, і не чіпаємо з'єднання. */
@SuppressLint("MissingPermission")
final class BtPair {
  interface End { void on(boolean ok); }
  static final int STEP = 400, MAX = 90000, START = 6000; static int QUICK = 7000;
  static final String ASK = "🔑 Введіть у вікні телефона 6 цифр з екрана плати. Якщо екрана немає, спробуйте 123456. Вікна не видно? Відкрийте шторку сповіщень.";
  static final String STALE = "Плата забула спарювання з цим телефоном: так буває після перепрошивання чи скидання.";
  // ---------- що насправді робить Android: вікно PIN і причина відмови ----------
  static volatile long askT, doneT; static volatile int why; static volatile String who; private static boolean heard; static BooleanSupplier ui = () -> true;
  static long now() { return System.nanoTime() / 1000000 + 1; }
  static void event(boolean ask, int reason) { if (ask) askT = now(); else { doneT = now(); why = reason; } }
  static void listen(android.content.Context c) {
    if (heard) return; heard = true;
    try {
      android.content.IntentFilter f = new android.content.IntentFilter("android.bluetooth.device.action.PAIRING_REQUEST"); f.addAction("android.bluetooth.device.action.BOND_STATE_CHANGED");
      c.registerReceiver(new android.content.BroadcastReceiver() {
        @Override public void onReceive(android.content.Context x, android.content.Intent i) {
          BluetoothDevice e = i.getParcelableExtra("android.bluetooth.device.extra.DEVICE"); if (e != null && who != null && !who.equals(e.getAddress())) return; // не наша плата
          if (i.getAction().endsWith("PAIRING_REQUEST")) event(true, 0);
          else if (i.getIntExtra("android.bluetooth.device.extra.BOND_STATE", 0) != BluetoothDevice.BOND_BONDING) event(false, i.getIntExtra("android.bluetooth.device.extra.REASON", 0));
        }
      }, f);
    } catch (Throwable ignored) {}
  }
  /** Вікно PIN зараз відкрите: стандарт дає на відповідь 30 секунд. */
  static boolean asking() { return askT > doneT && now() - askT < WAIT; }
  static int WAIT = 35000;
  // ---------- спарювання в налаштуваннях телефона ----------
  /** Вікно PIN, яке просить застосунок, Android може показати сповіщенням, що швидко ховається. У налаштуваннях Bluetooth воно завжди справжнє. */
  static Runnable sys, back; static boolean here; static int LONG = 240000;
  static boolean bySys() { return sys != null && !here && ui.getAsBoolean(); }
  static final String SYS = "📲 Спаруйте в налаштуваннях телефона: у списку Bluetooth торкніться «%s» і введіть 6 цифр з екрана плати. Немає в списку? Натисніть RST на платі й оновіть список. Далі я під'єднаюсь сам.";
  private static void viaSys(BluetoothDevice d, Handler h, BooleanSupplier alive, First then, Runnable bad) {
    who = d.getAddress(); why = -1; final long t0 = now(); sys.run();
    h.postDelayed(new Runnable() { public void run() {
      if (!alive.getAsBoolean()) return;
      if (bonded(d)) { if (back != null) back.run(); h.postDelayed(() -> { if (alive.getAsBoolean()) then.on(true); }, 1500); return; }
      if (now() - t0 > LONG && !bonding(d)) { why = -1; bad.run(); } else h.postDelayed(this, 500);
    } }, 500);
  }
  static String bad() {
    if (why == -1) return "Плату так і не спаровано. Спробуйте ще раз: у налаштуваннях Bluetooth торкніться її назви й введіть 6 цифр з екрана плати.";
    String w = why == 1 ? "цифри не підійшли" : why == 2 || why == 8 ? "плата перервала спарювання" : why == 3 ? "вікно закрито без цифр" : why == 4 ? "плата зникла зі зв'язку" : why == 6 ? "вийшов час, на цифри є 30 секунд" : why == 7 ? "забагато спроб, перезапустіть плату кнопкою RST і зачекайте хвилину" : "PIN не підійшов або вікно закрито";
    return "Спарювання не вдалося: " + w + (why > 0 ? " (причина " + why + ")" : "") + ". Дивіться на екран саме цієї плати: цифри щоразу нові. Спробуйте ще раз.";
  }
  static String ask(BluetoothDevice d) { String n = null; try { n = d.getName(); } catch (Exception ignored) {} if (bySys() && !bonding(d) && !asking()) return SYS.replace("%s", n == null || n.isEmpty() ? "Meshtastic_…" : n); return n == null || n.isEmpty() ? ASK : ASK.replace("з екрана плати", "з екрана плати «" + n + "»"); }
  /** Саме LE: інакше деякі телефони пробують звичайний Bluetooth, якого плата не має. */
  static void create(BluetoothDevice d) { why = 0; try { if (Boolean.TRUE.equals(d.getClass().getMethod("createBond", int.class).invoke(d, BluetoothDevice.TRANSPORT_LE))) return; } catch (Throwable ignored) {} if (d.getBondState() == BluetoothDevice.BOND_NONE) d.createBond(); }
  static boolean bonded(BluetoothDevice d) { return d.getBondState() == BluetoothDevice.BOND_BONDED; }
  static boolean bonding(BluetoothDevice d) { return d.getBondState() == BluetoothDevice.BOND_BONDING; }
  /** Коди, що прямо кажуть про ключі: 5 і 15 — потрібне спарювання, 6 — ключа на платі немає, 61 — ключі різні, 137 — спарювання відхилено. */
  static boolean key(int st) { return st == 5 || st == 6 || st == 15 || st == 61 || st == 137; }

  static void await(BluetoothDevice d, Handler h, BooleanSupplier alive, End end) {
    who = d.getAddress();
    if (d.getBondState() == BluetoothDevice.BOND_NONE) create(d);
    h.postDelayed(new Runnable() {
      int t; boolean seen;
      public void run() {
        if (!alive.getAsBoolean()) return; t += STEP; int s = d.getBondState();
        if (s == BluetoothDevice.BOND_BONDED) { if (asking() && t < MAX) h.postDelayed(this, STEP); else end.on(true); return; } // старе спарювання ще числиться, а вікно вже відкрите
        if (s == BluetoothDevice.BOND_BONDING) seen = true; else if (seen || t >= START) { end.on(false); return; }
        if (t >= MAX) end.on(false); else h.postDelayed(this, STEP);
      }
    }, STEP);
  }
  interface First { void on(boolean bonded); }
  /**
   * Спершу спарювання, потім з'єднання. Якщо торкнутися захищеного поля без ключа, Android сам пробує спрощене
   * спарювання без PIN, плата його відхиляє, і людина бачить «невірний PIN», нічого не ввівши.
   * Швидка відмова (цифр ще ніхто не міг увести) — можливо, плата без PIN: тоді then(false) пробує з'єднатися так.
   */
  static void first(BluetoothDevice d, Handler h, BooleanSupplier alive, First then, Runnable bad) {
    if (bonded(d)) { then.on(true); return; } if (bySys()) { viaSys(d, h, alive, then, bad); return; } here = false; go(d, h, alive, then, bad, 0);
  }
  private static void go(BluetoothDevice d, Handler h, BooleanSupplier alive, First then, Runnable bad, int n) {
    final long t0 = now();
    await(d, h, alive, ok -> { if (ok) h.postDelayed(() -> { if (alive.getAsBoolean()) then.on(true); }, 800); else if (now() - t0 >= QUICK || why == 7) bad.run(); // людина встигла відповісти або плата просить зачекати
      else if (n < 1) h.postDelayed(() -> { if (alive.getAsBoolean()) { if (bonded(d)) then.on(true); else go(d, h, alive, then, bad, n + 1); } }, 2000); // вікно зникло швидше, ніж можна ввести цифри
      else if (askT >= t0) bad.run(); else h.postDelayed(() -> { if (alive.getAsBoolean()) then.on(false); }, 1500); });
  }
  /** Прибирає зі списку телефона лише цю плату, потім викликає then. */
  static void forget(BluetoothDevice d, Handler h, Runnable then, Runnable fail) {
    try { d.getClass().getMethod("removeBond").invoke(d); } catch (Exception e) { fail.run(); return; }
    h.postDelayed(new Runnable() { int t; public void run() { if (d.getBondState() == BluetoothDevice.BOND_NONE) then.run(); else if ((t += STEP) > 5000) fail.run(); else h.postDelayed(this, STEP); } }, STEP);
  }
}
