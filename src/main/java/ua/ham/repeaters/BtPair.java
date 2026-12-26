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
  static final String BAD = "Спарювання не вдалося: PIN не підійшов або вікно закрито. Цифри на екрані плати щоразу нові, дивіться на них саме під час запиту. Спробуйте ще раз.";
  static final String STALE = "Плата забула спарювання з цим телефоном: так буває після перепрошивання чи скидання.";
  static boolean bonded(BluetoothDevice d) { return d.getBondState() == BluetoothDevice.BOND_BONDED; }
  static boolean bonding(BluetoothDevice d) { return d.getBondState() == BluetoothDevice.BOND_BONDING; }
  /** Коди, що прямо кажуть про ключі: 5 і 15 — потрібне спарювання, 6 — ключа на платі немає, 61 — ключі різні, 137 — спарювання відхилено. */
  static boolean key(int st) { return st == 5 || st == 6 || st == 15 || st == 61 || st == 137; }

  static void await(BluetoothDevice d, Handler h, BooleanSupplier alive, End end) {
    if (d.getBondState() == BluetoothDevice.BOND_NONE) d.createBond();
    h.postDelayed(new Runnable() {
      int t; boolean seen;
      public void run() {
        if (!alive.getAsBoolean()) return; t += STEP; int s = d.getBondState();
        if (s == BluetoothDevice.BOND_BONDED) { end.on(true); return; }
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
    if (bonded(d)) { then.on(true); return; } final long t0 = System.nanoTime();
    await(d, h, alive, ok -> { if (ok) h.postDelayed(() -> { if (alive.getAsBoolean()) then.on(true); }, 800); else if ((System.nanoTime() - t0) / 1000000 < QUICK) h.postDelayed(() -> { if (alive.getAsBoolean()) then.on(false); }, 1500); else bad.run(); });
  }
  /** Прибирає зі списку телефона лише цю плату, потім викликає then. */
  static void forget(BluetoothDevice d, Handler h, Runnable then, Runnable fail) {
    try { d.getClass().getMethod("removeBond").invoke(d); } catch (Exception e) { fail.run(); return; }
    h.postDelayed(new Runnable() { int t; public void run() { if (d.getBondState() == BluetoothDevice.BOND_NONE) then.run(); else if ((t += STEP) > 5000) fail.run(); else h.postDelayed(this, STEP); } }, STEP);
  }
}
