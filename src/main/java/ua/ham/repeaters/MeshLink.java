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
    stopScan(); sc = ad.getBluetoothLeScanner();
    scb = new ScanCallback() {
      @Override public void onScanResult(int t, ScanResult r) { BluetoothDevice d = r.getDevice(); String n = d.getName(); cb.found(d.getAddress(), n == null ? "" : n, r.getRssi()); }
      @Override public void onScanFailed(int e) { cb.state(2, "Пошук Bluetooth не вдався (код " + e + ")."); }
    };
    ScanFilter f = new ScanFilter.Builder().setServiceUuid(new ParcelUuid(SVC)).build();
    sc.startScan(java.util.Collections.singletonList(f), new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(), scb);
    cb.state(3, "Шукаю пристрої Meshtastic поруч (10 с)…");
    new android.os.Handler(ctx.getMainLooper()).postDelayed(this::stopScan, 10000);
  }
  void stopScan() { try { if (sc != null && scb != null) sc.stopScan(scb); } catch (Exception ignored) {} scb = null; }

  public void ble(String addr) { had = false; ble(addr, false); }
  void ble(String addr, boolean auto) {
    if (!auto) stop(); stopScan(); last = addr; on = true; final int my = ++gen; busyOp = false; reading = false;
    BluetoothAdapter ad = ((BluetoothManager) ctx.getSystemService(Context.BLUETOOTH_SERVICE)).getAdapter();
    BluetoothDevice dev = ad.getRemoteDevice(addr);
    if (!auto) cb.state(3, "Bluetooth: з'єднуюсь з " + addr + "… (якщо спитає PIN — він на екрані пристрою, типово 123456)");
    gatt = dev.connectGatt(ctx, auto, new BluetoothGattCallback() {
      @Override public void onConnectionStateChange(BluetoothGatt g, int st, int ns) {
        if (gen != my) { try { g.close(); } catch (Exception ignored) {} return; }
        if (ns == BluetoothProfile.STATE_CONNECTED) { if (!g.requestMtu(512)) g.discoverServices(); }
        else if (ns == BluetoothProfile.STATE_DISCONNECTED) { on = false; gatt = null; cTo = cFrom = null; try { g.close(); } catch (Exception ignored) {} if (had) { cb.state(3, "Bluetooth: зв'язок зник, під'єднаюсь, щойно вузол з'явиться…"); new android.os.Handler(ctx.getMainLooper()).postDelayed(() -> { if (gen == my) ble(last, true); }, 1500); }
          else cb.state(0, "Bluetooth: з'єднання не вдалося (код " + st + ")."); }
      }
      @Override public void onMtuChanged(BluetoothGatt g, int mtu, int st) { g.discoverServices(); }
      @Override public void onServicesDiscovered(BluetoothGatt g, int st) {
        BluetoothGattService s = g.getService(SVC);
        if (s == null) { cb.state(2, "Це не пристрій Meshtastic (немає служби)."); g.disconnect(); return; }
        cTo = s.getCharacteristic(TO); cFrom = s.getCharacteristic(FROM);
        BluetoothGattCharacteristic n = s.getCharacteristic(NUM);
        if (n != null) { g.setCharacteristicNotification(n, true); BluetoothGattDescriptor d = n.getDescriptor(CCCD); if (d != null) { d.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE); busyOp = true; g.writeDescriptor(d); return; } }
        ready();
      }
      @Override public void onDescriptorWrite(BluetoothGatt g, BluetoothGattDescriptor d, int st) {
        busyOp = false;
        if (st != 0) { cb.state(2, "Bluetooth: пристрій відмовив (код " + st + "). Перевірте PIN і спробуйте ще раз."); g.disconnect(); return; }
        ready();
      }
      @Override public void onCharacteristicWrite(BluetoothGatt g, BluetoothGattCharacteristic c, int st) { busyOp = false; reading = true; pump(); }
      @Override public void onCharacteristicRead(BluetoothGatt g, BluetoothGattCharacteristic c, int st) {
        busyOp = false; byte[] v = c.getValue();
        if (st == 0 && v != null && v.length > 0) { cb.pkt(v); reading = true; } else reading = false;
        pump();
      }
      @Override public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c) { reading = true; pump(); }
    });
  }
  volatile boolean reading;
  void ready() { had = true; cb.state(1, "Bluetooth"); reading = true; pump(); }
  synchronized void pump() {
    if (!on || busyOp || gatt == null || cTo == null) return;
    byte[] w = q.poll();
    if (w != null) { cTo.setValue(w); cTo.setWriteType(BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT); busyOp = gatt.writeCharacteristic(cTo); if (!busyOp) q.add(w); return; }
    if (reading && cFrom != null) busyOp = gatt.readCharacteristic(cFrom);
  }

  public void send(byte[] toRadio) { q.add(toRadio); if (gatt != null) pump(); }
  public void stop() {
    boolean was = on || had; had = false; on = false; gen++; q.clear(); base = null;
    BluetoothGatt g = gatt; gatt = null; cTo = cFrom = null;
    if (g != null) { try { g.disconnect(); g.close(); } catch (Exception ignored) {} }
    if (was) cb.state(0, "Meshtastic відключено.");
  }
}
