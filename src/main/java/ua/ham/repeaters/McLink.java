// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import android.annotation.SuppressLint;
import android.bluetooth.*;
import android.bluetooth.le.*;
import android.content.Context;
import android.os.Handler;
import android.os.ParcelUuid;
import java.util.concurrent.ConcurrentLinkedQueue;

/** Плата з MeshCore companion через Bluetooth LE. Один запис і одне сповіщення — один кадр протоколу. */
@SuppressLint("MissingPermission")
public class McLink {
  final Context ctx; final AtsLink.Cb cb; final Handler h; final ConcurrentLinkedQueue<byte[]> q = new ConcurrentLinkedQueue<>();
  volatile int gen; volatile boolean on; BluetoothGatt gatt; BluetoothGattCharacteristic out; boolean busy; int tries;
  BluetoothLeScanner sc; ScanCallback scb;
  McLink(Context c, AtsLink.Cb cb) { ctx = c; this.cb = cb; h = new Handler(c.getMainLooper()); }
  BluetoothAdapter ad() { return ((BluetoothManager) ctx.getSystemService(Context.BLUETOOTH_SERVICE)).getAdapter(); }

  public void scan() {
    BluetoothAdapter a = ad(); if (a == null || !a.isEnabled()) { cb.state(2, "Увімкніть Bluetooth на телефоні."); return; }
    stopScan(); sc = a.getBluetoothLeScanner();
    scb = new ScanCallback() {
      @Override public void onScanResult(int t, ScanResult r) { String n = r.getScanRecord() != null ? r.getScanRecord().getDeviceName() : null; if (n == null) n = r.getDevice().getName(); cb.found(r.getDevice().getAddress(), n == null ? "" : n, r.getRssi()); }
      @Override public void onScanFailed(int e) { cb.state(2, "Пошук Bluetooth не вдався (код " + e + ")."); }
    };
    sc.startScan(java.util.Collections.singletonList(new ScanFilter.Builder().setServiceUuid(new ParcelUuid(AtsLink.SVC)).build()), new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(), scb);
    cb.state(3, "Шукаю плату поруч (10 с)…"); h.postDelayed(this::stopScan, 10000);
  }
  void stopScan() { try { if (sc != null && scb != null) sc.stopScan(scb); } catch (Exception ignored) {} scb = null; }

  String last; long t0, healT; boolean first;
  public void ble(String addr) { if (!on && (gatt != null || first) && addr.equals(last) && System.currentTimeMillis() - t0 < 60000) return; BtPair.listen(ctx); stop(); tries = 0; t0 = System.currentTimeMillis(); stopScan(); last = addr; first = true; final int my = ++gen; BluetoothDevice d = ad().getRemoteDevice(addr);
    if (!BtPair.bonded(d)) cb.state(3, BtPair.ask(d));
    BtPair.first(d, h, () -> gen == my, ok -> { first = false; open(addr); }, () -> { first = false; gen++; cb.state(0, BtPair.bad()); });
  }
  public void forget() { String a = last; if (a == null) return; stop(); final int my = gen; BtPair.forget(ad().getRemoteDevice(a), h, () -> { if (gen == my) ble(a); }, () -> cb.state(0, "Не вдалося. Видаліть плату в налаштуваннях Bluetooth телефона й спробуйте знову.")); }
  void open(String addr) {
    stopScan(); final int my = ++gen; synchronized (this) { busy = false; } cb.state(3, tries == 0 ? "Bluetooth: з'єднуюсь… Якщо спитає PIN, він на екрані плати." : "Bluetooth: пробую ще раз…");
    last = addr; BtPair.who = addr; final BluetoothDevice dev = ad().getRemoteDevice(addr); final boolean pre = BtPair.bonded(dev);
    gatt = dev.connectGatt(ctx, false, new BluetoothGattCallback() {
      BluetoothGattDescriptor cccd; int auth; boolean pairing, lost;
      void end(String m) { gen++; on = false; pairing = false; out = null; q.clear(); BluetoothGatt g = gatt; gatt = null; if (g != null) { try { g.disconnect(); g.close(); } catch (Exception ignored) {} } cb.state(0, m); }
      void pair(BluetoothGatt g) {
        if (pairing) return; pairing = true; cb.state(3, BtPair.ask(dev));
        BtPair.await(dev, h, () -> gen == my, ok -> { if (!ok) { end(BtPair.bad()); return; } pairing = false; if (lost) again(0); else h.postDelayed(() -> { if (gen == my && !lost) arm(g); }, 600); });
      }
      boolean fixing;
      /** Плата не впізнала телефон. Android міг уже сам відкрити вікно PIN — тоді чекаємо; інакше прибираємо мертве спарювання й робимо нове. */
      void stale(BluetoothGatt g) {
        if (fixing || pairing) return; fixing = true;
        h.postDelayed(() -> { fixing = false; if (gen != my || pairing) return; if (BtPair.bonding(dev) || BtPair.asking()) { pair(g); return; }
          if (BtPair.now() - healT < 120000 && healT > 0 || !BtPair.ui.getAsBoolean()) { end(BtPair.STALE); return; } healT = BtPair.now();
          on = false; gen++; out = null; q.clear(); { BluetoothGatt z = gatt; gatt = null; if (z != null) try { z.disconnect(); z.close(); } catch (Exception ignored) {} } cb.state(3, "Плата забула цей телефон, спаровую заново…"); final int w = gen; BtPair.forget(dev, h, () -> { if (gen == w) ble(addr); }, () -> { if (gen == w) cb.state(0, BtPair.STALE); }); }, 1500);
      }
      void gone(int st) { lost = true; if (pairing) return; if (!on && (BtPair.bonding(dev) || BtPair.asking())) pair(gatt); else if (pre && BtPair.key(st)) stale(gatt); else again(st); }
      void again(int code) {
        gen++; on = false; out = null; BluetoothGatt g = gatt; gatt = null; if (g != null) { try { g.close(); } catch (Exception ignored) {} }
        // перше парування часто розриває зв'язок уже після введення PIN
        if (++tries <= 3) { final int w = gen; h.postDelayed(() -> { if (gen == w) open(addr); }, 2500); } else { q.clear(); cb.state(0, "Bluetooth: з'єднання не вдалося (код " + code + "). Перевірте PIN або видаліть плату зі списку Bluetooth телефона й спробуйте знову."); }
      }
      @Override public void onConnectionStateChange(BluetoothGatt g, int st, int ns) {
        if (gen != my) { g.close(); return; }
        if (ns == BluetoothProfile.STATE_CONNECTED) { if (!g.requestMtu(247)) g.discoverServices(); }
        else if (ns == BluetoothProfile.STATE_DISCONNECTED) h.post(() -> { if (gen == my) gone(st); });
      }
      @Override public void onMtuChanged(BluetoothGatt g, int mtu, int st) { g.discoverServices(); }
      @Override public void onServicesDiscovered(BluetoothGatt g, int st) {
        if (gen != my) return; BluetoothGattService s = g.getService(AtsLink.SVC); BluetoothGattCharacteristic t = s == null ? null : s.getCharacteristic(AtsLink.TX), r = s == null ? null : s.getCharacteristic(AtsLink.RX);
        cccd = t == null ? null : t.getDescriptor(MeshLink.CCCD);
        if (r == null || cccd == null) { tries = 9; cb.state(2, "Це не плата MeshCore. Потрібна прошивка companion з Bluetooth (ble)."); g.disconnect(); return; }
        out = r; g.setCharacteristicNotification(t, true); arm(g);
      }
      void arm(BluetoothGatt g) { cccd.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE); g.writeDescriptor(cccd); }
      @Override public void onDescriptorWrite(BluetoothGatt g, BluetoothGattDescriptor d, int st) {
        if (gen != my) return;
        if (st != 0) { h.post(() -> { if (gen != my || lost) return; if (pre && BtPair.key(st)) stale(g); else if (!BtPair.bonded(dev)) pair(g); else if (auth++ < 3) h.postDelayed(() -> { if (gen == my && !lost) arm(g); }, 800); else end("Bluetooth: плата відмовила (код " + st + ")."); }); return; } // чекаємо, доки введуть PIN
        tries = 0; on = true; cb.state(1, "Bluetooth"); pump();
      }
      @Override public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c) { byte[] v = c.getValue(); if (gen == my && v != null) cb.rx(v, v.length); }
      @Override public void onCharacteristicWrite(BluetoothGatt g, BluetoothGattCharacteristic c, int st) { synchronized (McLink.this) { busy = false; } pump(); }
    }, BluetoothDevice.TRANSPORT_LE);
  }
  synchronized void pump() {
    BluetoothGatt g = gatt; if (!on || busy || g == null || out == null) return; byte[] b = q.poll(); if (b == null) return;
    out.setWriteType(BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT); out.setValue(b); busy = g.writeCharacteristic(out);
  }
  public void send(byte[] b) { if (!on) return; q.add(b); pump(); }
  public void stop() {
    boolean was = gatt != null || first; first = false; on = false; gen++; q.clear(); synchronized (this) { busy = false; } BluetoothGatt g = gatt; gatt = null; out = null;
    if (g != null) { try { g.disconnect(); g.close(); } catch (Exception ignored) {} } if (was) cb.state(0, "Відключено.");
  }
}
