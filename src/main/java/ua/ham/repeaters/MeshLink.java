// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import android.annotation.SuppressLint;
import android.bluetooth.*;
import android.bluetooth.le.*;
import android.content.Context;
import android.os.ParcelUuid;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.UUID;
import java.util.concurrent.ConcurrentLinkedQueue;

/**
 * Meshtastic по Wi-Fi (HTTP API /api/v1/toradio, /api/v1/fromradio) і Bluetooth LE
 * (служба 6ba1b218…, характеристики ToRadio / FromRadio / FromNum — за meshtastic docs «Client API»).
 * Наверх віддає сирі protobuf FromRadio, приймає сирі ToRadio.
 */
@SuppressLint("MissingPermission")
public class MeshLink {
  public interface Cb { void pkt(byte[] fromRadio); void state(int s, String msg); void found(String addr, String name, int rssi); }
  static final UUID SVC = UUID.fromString("6ba1b218-15a8-461f-9fa8-5dcae273eafd");
  static final UUID TO = UUID.fromString("f75c76d2-129e-4dad-a1dd-7866124401e7");
  static final UUID FROM = UUID.fromString("2c55e69e-4993-11ed-b878-0242ac120002");
  static final UUID NUM = UUID.fromString("ed9da18c-a800-4f66-a670-aa7547e34453");
  static final UUID CCCD = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb");

  final Context ctx; final Cb cb;
  final ConcurrentLinkedQueue<byte[]> q = new ConcurrentLinkedQueue<>();
  volatile boolean on;
  String last; boolean had; // had — зв'язок уже був, тоді після обриву чекаємо пристрій, а не здаємось
  public MeshLink(Context c, Cb cb) { ctx = c; this.cb = cb; }

  // ---------------- Wi-Fi ----------------
  String base; volatile int gen; // gen: старі потоки й callback-и не чіпають нове з'єднання
  public void wifi(String host) {
    stop(); on = true; final int my = ++gen;
    base = "http://" + host.replaceAll("^https?://", "").replaceAll("/+$", "");
    cb.state(3, "Wi-Fi: з'єднуюсь з " + base + "…");
    new Thread(() -> {
      int fails = 0, idle = 0; boolean up = false, seen = false; byte[] w = null;
      while (on && gen == my) {
        try {
          if (up) while (w != null || (w = q.poll()) != null) { http("PUT", "/api/v1/toradio", w); w = null; idle = 0; }
          byte[] r = http("GET", "/api/v1/fromradio?all=false", null);
          if (gen != my) return;
          fails = 0;
          if (!up) { up = true; cb.state(1, "Wi-Fi"); }
          if (r.length > 0) { cb.pkt(r); idle = 0; } else Thread.sleep(idle++ > 5 ? 700 : 150);
        } catch (Exception e) {
          if (gen != my) return;
          if (up && ++fails == 4) { cb.state(3, "Wi-Fi: вузол зник, чекаю на нього…"); up = false; seen = true; }
          if (!up && !seen && ++fails >= 4) { on = false; base = null; cb.state(0, "Wi-Fi: немає зв'язку з вузлом (" + e.getMessage() + "). Перевірте IP і що телефон у тій самій мережі."); return; }
          try { Thread.sleep(1500); } catch (InterruptedException ignored) {}
        }
      }
    }).start();
  }
  byte[] http(String m, String path, byte[] body) throws Exception {
    HttpURLConnection c = (HttpURLConnection) new URL(base + path).openConnection();
    c.setConnectTimeout(4000); c.setReadTimeout(6000); c.setRequestMethod(m);
    c.setRequestProperty("Accept", "application/x-protobuf");
    if (body != null) { c.setDoOutput(true); c.setRequestProperty("Content-Type", "application/x-protobuf"); try (OutputStream o = c.getOutputStream()) { o.write(body); } }
    int code = c.getResponseCode(); if (code / 100 != 2) throw new Exception("HTTP " + code);
    try (InputStream in = c.getInputStream()) { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[2048]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); return o.toByteArray(); }
    finally { c.disconnect(); }
  }

  // ---------------- Bluetooth LE ----------------
  BluetoothLeScanner sc; ScanCallback scb; BluetoothGatt gatt; BluetoothGattCharacteristic cTo, cFrom;
  volatile boolean busyOp;

  public void scan() {
    BluetoothAdapter ad = ((BluetoothManager) ctx.getSystemService(Context.BLUETOOTH_SERVICE)).getAdapter();
    if (ad == null || !ad.isEnabled()) { cb.state(2, "Увімкніть Bluetooth на телефоні."); return; }
    stopScan(); final int my = gen; final java.util.Set<String> hits = new java.util.HashSet<>(); sc = ad.getBluetoothLeScanner();
    scb = new ScanCallback() {
      @Override public void onScanResult(int t, ScanResult r) { BluetoothDevice d = r.getDevice(); String n = d.getName(); hits.add(d.getAddress()); cb.found(d.getAddress(), n == null ? "" : n, r.getRssi()); }
      @Override public void onScanFailed(int e) { cb.state(2, "Пошук Bluetooth не вдався (код " + e + ")."); }
    };
    ScanFilter f = new ScanFilter.Builder().setServiceUuid(new ParcelUuid(SVC)).build();
    sc.startScan(java.util.Collections.singletonList(f), new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(), scb);
    cb.state(3, "Шукаю пристрої Meshtastic поруч (10 с)…");
    final ScanCallback mine = scb;
    h().postDelayed(() -> { if (scb != mine) return; stopScan(); if (gen != my || on) return; cb.state(0, !hits.isEmpty() ? "Плату знайдено: виберіть її у списку." : blindGps() ? NOGPS : "Нових плат не чути. Увімкніть плату поруч і натисніть на ній RST. Якщо вона зараз з'єднана з іншим телефоном, відключіть її там: плата тримає лише один зв'язок."); }, 10000);
  }
  static final String NOGPS = "Увімкніть «Місцезнаходження» в шторці телефона на час пошуку: до Android 12 без нього телефон не показує Bluetooth-пристроїв. Застосунок місця нікуди не передає.";
  /** До Android 12 пошук Bluetooth мовчки нічого не знаходить, коли вимкнено геолокацію. */
  boolean blindGps() { try { return android.os.Build.VERSION.SDK_INT < 31 && android.provider.Settings.Secure.getInt(ctx.getContentResolver(), "location_mode", 3) == 0; } catch (Throwable e) { return false; } }
  void stopScan() { try { if (sc != null && scb != null) sc.stopScan(scb); } catch (Exception ignored) {} scb = null; }

  // ---------- відновлення зв'язку ----------
  static int LIMIT = 20000, SEEK = 12000, BACK = 45000; ScanCallback skb; BluetoothLeScanner sks;
  void unseek() { ScanCallback k = skb; skb = null; try { if (sks != null && k != null) sks.stopScan(k); } catch (Exception ignored) {} }
  /** Спершу переконуємось, що плату чути, і лише тоді з'єднуємось: інакше Android може чекати на неї без кінця. */
  void seek(String addr) {
    unseek(); final int my = ++gen; on = true; cb.state(3, "Bluetooth: шукаю плату…"); final boolean[] hit = {false}, no = {false};
    Runnable blind = () -> { if (gen != my || hit[0]) return; hit[0] = true; unseek(); if (!no[0] && !blindGps()) cb.state(3, "Плату не чути. Перевірте, чи вона ввімкнена й поруч, чи не з'єднана з іншим телефоном або застосунком Meshtastic. Якщо все гаразд, натисніть на платі RST. Я під'єднаюсь, щойно вона озветься."); open(addr, true); };
    try {
      BluetoothAdapter ad = ((BluetoothManager) ctx.getSystemService(Context.BLUETOOTH_SERVICE)).getAdapter();
      if (ad == null || !ad.isEnabled()) { cb.state(3, "Увімкніть Bluetooth на телефоні, далі я під'єднаюсь сам."); h().postDelayed(() -> { if (gen == my) seek(addr); }, 5000); return; }
      sks = ad.getBluetoothLeScanner(); skb = new ScanCallback() {
        @Override public void onScanResult(int t, ScanResult r) { h().post(() -> { if (gen != my || hit[0]) return; hit[0] = true; unseek(); h().postDelayed(() -> { if (gen == my) open(addr, false); }, 300); }); }
        @Override public void onScanFailed(int e) { no[0] = true; h().post(blind); }
      };
      sks.startScan(java.util.Collections.singletonList(new ScanFilter.Builder().setDeviceAddress(addr).build()), new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(), skb);
    } catch (Exception e) { no[0] = true; h().post(blind); return; }
    h().postDelayed(blind, SEEK);
  }
  /** Кнопка «почати заново»: стерти все, що зависло, і шукати плату з нуля. */
  public void again() { String a = last; if (a == null) return; stop(); if (!BtPair.bonded(dev(a))) { ble(a); return; } last = a; had = true; lostN = 0; tries = 0; seek(a); }
  long healT; int tries, lostN; static int HANG = 20000; long t0; android.os.Handler h; boolean pairing;
  android.os.Handler h() { if (h == null) h = new android.os.Handler(ctx.getMainLooper()); return h; }
  BluetoothDevice dev(String a) { return ((BluetoothManager) ctx.getSystemService(Context.BLUETOOTH_SERVICE)).getAdapter().getRemoteDevice(a); }
  public void ble(String addr) {
    if (on && !had && base == null && addr.equals(last) && System.currentTimeMillis() - t0 < 60000) return; // другий дотик під час введення PIN усе скасував би
    BtPair.listen(ctx); stop(); had = false; tries = 0; lostN = 0; t0 = System.currentTimeMillis(); stopScan(); last = addr; on = true; final int my = ++gen; BluetoothDevice d = dev(addr);
    if (!BtPair.bonded(d)) cb.state(3, BtPair.ask(d));
    if (BtPair.bonded(d)) { had = true; seek(addr); return; } // знайому плату спершу шукаємо в ефірі
    BtPair.first(d, h(), () -> gen == my, ok -> { if (!ok) cb.state(3, "Bluetooth: вікно PIN не спрацювало, пробую з'єднатися без нього…"); open(addr, false); }, () -> { on = false; gen++; cb.state(0, BtPair.bad()); });
  }
  /** Плати, вже спаровані з телефоном: підключаються без пошуку й без PIN. Ім'я Meshtastic закінчується на «_1a2b». */
  @android.annotation.SuppressLint("MissingPermission")
  String known() {
    org.json.JSONArray a = new org.json.JSONArray();
    try { for (BluetoothDevice d : ((BluetoothManager) ctx.getSystemService(Context.BLUETOOTH_SERVICE)).getAdapter().getBondedDevices()) { String n = d.getName(); if (n != null && n.matches("(?i).*_[0-9a-f]{4}")) a.put(new org.json.JSONArray().put(d.getAddress()).put(n)); } } catch (Exception ignored) {}
    return a.toString();
  }
  /** Телефон пам'ятає плату, а вона його — ні: забути й спарувати заново. */
  public void forget() { String a = last; if (a == null) return; stop(); final int my = gen; BtPair.forget(dev(a), h(), () -> { if (gen == my) ble(a); }, () -> cb.state(0, "Не вдалося. Видаліть плату в налаштуваннях Bluetooth телефона й спробуйте знову.")); }
  /** Прибрати плату з телефона зовсім: відключити й стерти спарювання. Інших пристроїв не чіпає. */
  public void remove(String a, java.util.function.Consumer<Boolean> done) {
    try { if (a.equals(last)) { stop(); last = null; } healT = 0; BluetoothDevice d = dev(a);
      if (d.getBondState() == BluetoothDevice.BOND_NONE) { done.accept(true); return; }
      BtPair.forget(d, h(), () -> done.accept(true), () -> done.accept(false));
    } catch (Exception e) { done.accept(false); }
  }
  void open(String addr, boolean auto) {
    stopScan(); last = addr; BtPair.who = addr; on = true; final int my = ++gen; busyOp = false; reading = false; pairing = false;
    BluetoothDevice dev = dev(addr); final boolean pre = BtPair.bonded(dev);
    if (!auto) cb.state(3, had ? "Bluetooth: відновлюю зв'язок…" : tries > 0 ? "Bluetooth: пробую ще раз…" : "Bluetooth: з'єднуюсь з " + addr + "… Якщо спитає PIN, він на екрані плати.");
    gatt = dev.connectGatt(ctx, auto, new BluetoothGattCallback() {
      boolean fresh2; BluetoothGattDescriptor cccd; boolean lost, probe, fine, link, asked;
      /** Android не завжди каже, що з'єднатися не вийшло: рахуємо час самі. */
      void limit() { h().postDelayed(() -> { if (gen != my || link || lost || pairing || fixing) return; if (BtPair.bonding(dev) || BtPair.asking()) { limit(); return; } BluetoothGatt g = gatt; if (g != null) try { g.disconnect(); } catch (Exception ignored) {} gone(8); }, auto ? lostN > 10 ? BACK * 6 : BACK : LIMIT); }
      void look(BluetoothGatt g) { if (asked || gen != my || lost) return; asked = true; g.discoverServices(); }
      boolean fixing;
      /** Плата не впізнала телефон. Android міг уже сам відкрити вікно PIN — тоді чекаємо; інакше прибираємо мертве спарювання й робимо нове. */
      void stale(BluetoothGatt g) {
        if (fixing || pairing) return; fixing = true;
        h().postDelayed(() -> { fixing = false; if (gen != my || pairing) return; if (BtPair.bonding(dev) || BtPair.asking()) { pair(g); return; }
          if (BtPair.now() - healT < 120000 && healT > 0 || !BtPair.ui.getAsBoolean()) { end(BtPair.STALE); return; } healT = BtPair.now();
          had = false; on = false; gen++; cTo = cFrom = null; q.clear(); { BluetoothGatt z = gatt; gatt = null; if (z != null) try { z.disconnect(); z.close(); } catch (Exception ignored) {} } cb.state(3, "Плата забула цей телефон, спаровую заново…"); final int w = gen; BtPair.forget(dev, h(), () -> { if (gen == w) ble(addr); }, () -> { if (gen == w) cb.state(0, BtPair.STALE); }); }, 1500);
      }
      /** Плата з'єдналась, але мовчить: не чекаємо вічно, а починаємо заново. */
      void watch() { h().postDelayed(() -> { if (gen != my || fine || lost || pairing || fixing) return; BluetoothGatt g = gatt; if (BtPair.bonding(dev) || BtPair.asking()) { pair(g); return; } // людина саме вводить PIN
        if (g != null) try { g.disconnect(); } catch (Exception ignored) {} gone(8); }, HANG); }
      void good() { fine = true; tries = 0; lostN = 0; ready(); }
      void end(String m) { on = false; pairing = false; gen++; BluetoothGatt g = gatt; gatt = null; cTo = cFrom = null; q.clear(); had = false; if (g != null) { try { g.disconnect(); g.close(); } catch (Exception ignored) {} } cb.state(0, m); }
      void retry(int ms) { pairing = false; tries++; BluetoothGatt g = gatt; gatt = null; cTo = cFrom = null; if (g != null) { try { g.close(); } catch (Exception ignored) {} } h().postDelayed(() -> { if (gen == my) open(addr, false); }, ms); }
      void pair(BluetoothGatt g) {
        if (pairing) return; pairing = true; cb.state(3, BtPair.ask(dev));
        BtPair.await(dev, h(), () -> gen == my, ok -> {
          if (!ok) { end(BtPair.bad()); return; } if (lost) { retry(800); return; }
          pairing = false; if (fine) return; h().postDelayed(() -> { if (gen == my && !lost && !fine && gatt == g) { arm(g); watch(); } }, 600);
        });
      }
      /** Плата дозволяє підписку й без ключа, тож «з'єднано» кажемо лише після першого вдалого читання. */
      void check(BluetoothGatt g) { probe = true; busyOp = cFrom != null && g.readCharacteristic(cFrom); if (!busyOp) { probe = false; good(); } }
      void arm(BluetoothGatt g) { cccd.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE); busyOp = true; g.writeDescriptor(cccd); }
      void gone(int st) {
        lost = true; cTo = cFrom = null; if (pairing) return; // вікно PIN ще відкрите: дочекаємось відповіді
        if (had) { BluetoothGatt g = gatt; gatt = null; try { if (g != null) g.close(); } catch (Exception ignored) {} on = false; if (pre && BtPair.key(st)) { stale(null); return; } if (link) cb.state(3, "Bluetooth: зв'язок зник (код " + st + "), під'єднаюсь, щойно вузол з'явиться…"); lostN++; h().postDelayed(() -> { if (gen != my) return; if (lostN == 1) open(last, false); else seek(last); }, 2000); return; } // раз одразу, далі спершу шукаємо плату
        if (BtPair.bonding(dev) || BtPair.asking()) { pair(gatt); return; }
        if (pre && BtPair.key(st)) { stale(gatt); return; }
        if (tries < 3 && (st == 133 || st == 8 || st == 147 || !pre && BtPair.bonded(dev))) { retry(1500); return; }
        end("Bluetooth: з'єднання не вдалося (код " + st + "). Перевірте, чи плата ввімкнена, поруч і не з'єднана з іншим телефоном чи застосунком.");
      }
      @Override public void onConnectionStateChange(BluetoothGatt g, int st, int ns) {
        if (gen != my) { try { g.close(); } catch (Exception ignored) {} return; }
        if (ns == BluetoothProfile.STATE_CONNECTED) { link = true; watch(); if (g.requestMtu(512)) h().postDelayed(() -> look(g), 3000); else look(g); } // відповіді на MTU може й не бути
        else if (ns == BluetoothProfile.STATE_DISCONNECTED) h().post(() -> { if (gen == my && !lost) gone(st); });
      }
      @Override public void onMtuChanged(BluetoothGatt g, int mtu, int st) { h().post(() -> look(g)); }
      @Override public void onServicesDiscovered(BluetoothGatt g, int st) {
        BluetoothGattService s = g.getService(SVC);
        // порожній список — це збій або застаріла пам'ять телефона після перепрошивання, а не чужий пристрій
        if (s == null && (st != 0 || g.getServices().isEmpty() || !fresh2)) { fresh2 = true; h().post(() -> { if (gen != my || lost) return; try { g.getClass().getMethod("refresh").invoke(g); } catch (Throwable ignored) {} h().postDelayed(() -> { if (gen == my && !lost) g.discoverServices(); }, 1000); }); return; }
        if (s == null) { h().post(() -> { if (gen == my) end("Це не пристрій Meshtastic (немає служби). Якщо на платі MeshCore, відкрийте вкладку «MeshCore»."); }); return; }
        cTo = s.getCharacteristic(TO); cFrom = s.getCharacteristic(FROM);
        BluetoothGattCharacteristic n = s.getCharacteristic(NUM);
        if (n != null) { g.setCharacteristicNotification(n, true); BluetoothGattDescriptor d = n.getDescriptor(CCCD); if (d != null) { cccd = d; arm(g); return; } }
        check(g);
      }
      @Override public void onDescriptorWrite(BluetoothGatt g, BluetoothGattDescriptor d, int st) {
        if (gen != my) return; busyOp = false;
        // «ще не спаровано» — не відмова: телефон саме показує вікно PIN, з'єднання не чіпаємо
        if (st != 0) { h().post(() -> { if (gen != my || lost) return; if (pre && BtPair.key(st)) stale(g); else if (!BtPair.bonded(dev)) pair(g); else if (tries++ < 3) h().postDelayed(() -> { if (gen == my && !lost) arm(g); }, 800); else end("Bluetooth: плата відмовила (код " + st + ")."); }); return; }
        check(g);
      }
      @Override public void onCharacteristicWrite(BluetoothGatt g, BluetoothGattCharacteristic c, int st) { if (gen != my) return; opN++; busyOp = false; reading = true; pump(); }
      @Override public void onCharacteristicRead(BluetoothGatt g, BluetoothGattCharacteristic c, int st) {
        if (gen != my) return; opN++; busyOp = false; byte[] v = c.getValue();
        if (probe) {
          probe = false;
          if (st != 0) { h().post(() -> { if (gen != my || lost) return; if (pre && BtPair.key(st)) stale(g); else if (!BtPair.bonded(dev)) pair(g); else if (tries++ < 3) h().postDelayed(() -> { if (gen == my && !lost) check(g); }, 800); else end("Bluetooth: плата не віддає даних (код " + st + ")."); }); return; }
          if (v != null && v.length > 0) cb.pkt(v); good(); return;
        }
        if (st == 0 && v != null && v.length > 0) { cb.pkt(v); reading = true; } else { reading = fresh; fresh = false; } // «є нове» могло прийти саме під час цього читання
        pump();
      }
      @Override public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c) { fresh = true; reading = true; pump(); }
      { limit(); kill = () -> { if (gen != my || lost) return; BluetoothGatt g = gatt; if (g != null) try { g.disconnect(); } catch (Exception ignored) {} gone(8); }; }
    });
  }
  volatile int opN; int opWas, stuck; Runnable kill; volatile boolean reading, fresh; static int POLL = 15000;
  void ready() { had = true; cb.state(1, "Bluetooth"); reading = true; pump(); final int my = gen; h().postDelayed(() -> poll(my), POLL); }
  /** Деякі телефони гублять сповіщення Bluetooth: раз на 15 с перевіряємо пошту самі. */
  void poll(int my) {
    if (gen != my) return;
    // плата чи телефон не відповіли на запит: без цього черга стояла б вічно, а листи не доходили б до телефона
    if (busyOp && opN == opWas) { if (++stuck >= 2) { stuck = 0; if (kill != null) kill.run(); return; } } else stuck = 0; opWas = opN;
    if (gatt != null && cFrom != null) { reading = true; pump(); } h().postDelayed(() -> poll(my), POLL); }
  synchronized void pump() {
    if (!on || busyOp || gatt == null || cTo == null) return;
    byte[] w = q.poll();
    if (w != null) { cTo.setValue(w); cTo.setWriteType(BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT); busyOp = gatt.writeCharacteristic(cTo); if (!busyOp) { q.add(w); soon(); } return; }
    if (reading && cFrom != null) { busyOp = gatt.readCharacteristic(cFrom); if (!busyOp) soon(); }
  }
  /** Телефон зайнятий іншою дією Bluetooth: пробуємо трохи згодом. */
  void soon() { final int my = gen; h().postDelayed(() -> { if (gen == my) pump(); }, 500); }

  public void send(byte[] toRadio) { q.add(toRadio); if (gatt != null) { pump(); hotT = BtPair.now() + 60000; if (hotG != gen) { hotG = gen; hot(gen); } } }
  long hotT; int hotG = -1; static int HOT = 2000;
  /** Після надсилання чекаємо підтвердження: хвилину заглядаємо до плати щодві секунди, не покладаючись на її сповіщення. */
  void hot(int my) { h().postDelayed(() -> { if (gen != my) return; if (BtPair.now() > hotT) { hotG = -1; return; } if (had && cFrom != null) { reading = true; pump(); } hot(my); }, HOT); }
  public void stop() {
    unseek(); boolean was = on || had; had = false; on = false; gen++; q.clear(); base = null;
    BluetoothGatt g = gatt; gatt = null; cTo = cFrom = null;
    if (g != null) { try { g.disconnect(); g.close(); } catch (Exception ignored) {} }
    if (was) cb.state(0, "Meshtastic відключено.");
  }
}
