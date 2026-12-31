// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import android.annotation.SuppressLint;
import android.bluetooth.*;
import android.bluetooth.le.*;
import android.content.Context;
import android.os.Handler;
import android.os.ParcelUuid;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.util.Arrays;
import java.util.UUID;
import java.util.concurrent.ConcurrentLinkedQueue;

/** Приймач ATS Mini: протокол Ad hoc через Bluetooth LE (Nordic UART) або TCP, порт 60000. Байти передаються без змін. */
@SuppressLint("MissingPermission")
public class AtsLink {
  public interface Cb { void rx(byte[] b, int n); void state(int s, String msg); void found(String addr, String name, int rssi); }
  static final UUID SVC = UUID.fromString("6E400001-B5A3-F393-E0A9-E50E24DCCA9E"), RX = UUID.fromString("6E400002-B5A3-F393-E0A9-E50E24DCCA9E"), TX = UUID.fromString("6E400003-B5A3-F393-E0A9-E50E24DCCA9E");
  final Context ctx; final Cb cb; final ConcurrentLinkedQueue<byte[]> q = new ConcurrentLinkedQueue<>();
  volatile int gen; volatile boolean on; Socket sock; BluetoothGatt gatt; BluetoothGattCharacteristic out; boolean busy; int max = 20;
  BluetoothLeScanner sc; ScanCallback scb;
  AtsLink(Context c, Cb cb) { ctx = c; this.cb = cb; }

  public void tcp(String host) {
    stop(); final int my = ++gen; cb.state(3, "Wi-Fi: з'єднуюсь з " + host + "…");
    new Thread(() -> {
      try (Socket s = new Socket()) {
        s.connect(new InetSocketAddress(host, 60000), 6000); s.setTcpNoDelay(true);
        if (gen != my) return;
        sock = s; on = true; cb.state(1, "Wi-Fi");
        Thread w = new Thread(() -> { try { while (gen == my) { byte[] b = q.poll(); if (b == null) Thread.sleep(15); else { s.getOutputStream().write(b); s.getOutputStream().flush(); } } } catch (Exception e) { try { s.close(); } catch (Exception ignored) {} } });
        w.start();
        byte[] b = new byte[8192]; int n; while (gen == my && (n = s.getInputStream().read(b)) >= 0) if (n > 0) cb.rx(b, n);
        if (gen == my) { on = false; gen++; cb.state(0, "Приймач закрив з'єднання."); }
      } catch (Exception e) { if (gen == my) { boolean was = on; on = false; gen++; cb.state(0, was ? "Wi-Fi: зв'язок утрачено." : "Wi-Fi: приймач не відповідає (" + e.getMessage() + ")."); } }
    }).start();
  }

  public void scan() {
    BluetoothAdapter ad = ((BluetoothManager) ctx.getSystemService(Context.BLUETOOTH_SERVICE)).getAdapter();
    if (ad == null || !ad.isEnabled()) { cb.state(2, "Увімкніть Bluetooth на телефоні."); return; }
    stopScan(); sc = ad.getBluetoothLeScanner();
    scb = new ScanCallback() {
      @Override public void onScanResult(int t, ScanResult r) { String n = r.getScanRecord() != null ? r.getScanRecord().getDeviceName() : null; if (n == null) n = r.getDevice().getName(); cb.found(r.getDevice().getAddress(), n == null ? "" : n, r.getRssi()); }
      @Override public void onScanFailed(int e) { cb.state(2, "Пошук Bluetooth не вдався (код " + e + ")."); }
    };
    sc.startScan(java.util.Collections.singletonList(new ScanFilter.Builder().setServiceUuid(new ParcelUuid(SVC)).build()), new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(), scb);
    cb.state(3, "Шукаю приймач поруч (10 с)…"); new Handler(ctx.getMainLooper()).postDelayed(this::stopScan, 10000);
  }
  void stopScan() { try { if (sc != null && scb != null) sc.stopScan(scb); } catch (Exception ignored) {} scb = null; }

  public void ble(String addr) {
    stop(); stopScan(); final int my = ++gen; cb.state(3, "Bluetooth: з'єднуюсь…");
    BluetoothDevice dev = ((BluetoothManager) ctx.getSystemService(Context.BLUETOOTH_SERVICE)).getAdapter().getRemoteDevice(addr);
    gatt = dev.connectGatt(ctx, false, new BluetoothGattCallback() {
      @Override public void onConnectionStateChange(BluetoothGatt g, int st, int ns) {
        if (gen != my) { g.close(); return; }
        if (ns == BluetoothProfile.STATE_CONNECTED) { if (!g.requestMtu(247)) g.discoverServices(); }
        else if (ns == BluetoothProfile.STATE_DISCONNECTED) { on = false; gen++; gatt = null; out = null; g.close(); cb.state(0, "Bluetooth: зв'язок утрачено (код " + st + ")."); }
      }
      @Override public void onMtuChanged(BluetoothGatt g, int mtu, int st) { if (st == 0) max = Math.max(20, mtu - 3); g.discoverServices(); }
      @Override public void onServicesDiscovered(BluetoothGatt g, int st) {
        BluetoothGattService s = g.getService(SVC); BluetoothGattCharacteristic t = s == null ? null : s.getCharacteristic(TX), r = s == null ? null : s.getCharacteristic(RX);
        BluetoothGattDescriptor d = t == null ? null : t.getDescriptor(MeshLink.CCCD);
        if (r == null || d == null) { cb.state(2, "На приймачі не ввімкнено Bluetooth → Ad hoc."); g.disconnect(); return; }
        out = r; g.setCharacteristicNotification(t, true); d.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE); g.writeDescriptor(d);
      }
      @Override public void onDescriptorWrite(BluetoothGatt g, BluetoothGattDescriptor d, int st) { if (gen != my) return; if (st != 0) { cb.state(2, "Bluetooth: приймач відмовив (код " + st + "). Зробіть на ньому Bluetooth → Unpair All і спробуйте ще раз."); g.disconnect(); return; } synchronized (AtsLink.this) { busy = false; } on = true; cb.state(1, "Bluetooth"); pump(); }
      @Override public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c) { byte[] v = c.getValue(); if (gen == my && v != null) cb.rx(v, v.length); }
      @Override public void onCharacteristicWrite(BluetoothGatt g, BluetoothGattCharacteristic c, int st) { synchronized (AtsLink.this) { busy = false; } pump(); }
    }, BluetoothDevice.TRANSPORT_LE);
  }
  synchronized void pump() {
    BluetoothGatt g = gatt; if (!on || busy || g == null || out == null) return; byte[] b = q.poll(); if (b == null) return;
    out.setWriteType(BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE); out.setValue(b); busy = g.writeCharacteristic(out);
  }
  public void send(byte[] b) { for (int i = 0; i < b.length; i += max) q.add(Arrays.copyOfRange(b, i, Math.min(b.length, i + max))); pump(); }
  public void stop() {
    boolean was = on; on = false; gen++; q.clear(); max = 20; busy = false;
    try { if (sock != null) sock.close(); } catch (Exception ignored) {} sock = null;
    BluetoothGatt g = gatt; gatt = null; out = null; if (g != null) { try { g.disconnect(); g.close(); } catch (Exception ignored) {} }
    if (was) cb.state(0, "Відключено.");
  }
}
