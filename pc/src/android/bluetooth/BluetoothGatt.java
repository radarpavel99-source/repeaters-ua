package android.bluetooth;

import java.util.*;
import org.json.*;
import ua.ham.repeaters.pc.Host;

/** Кожна дія йде на сторінку викликом pcBt, відповідь повертається через event у головному потоці. */
public class BluetoothGatt {
  public static final int GATT_SUCCESS = 0, STATE_CONNECTED = 2, STATE_DISCONNECTED = 0; static final Map<Integer, BluetoothGatt> all = new HashMap<>(); static int seq;
  final int id; final BluetoothDevice dev; final BluetoothGattCallback cb; final Map<String, BluetoothGattService> sv = new HashMap<>(); boolean closed;
  BluetoothGatt(BluetoothDevice d, boolean auto, BluetoothGattCallback c) { dev = d; cb = c; synchronized (all) { id = ++seq; all.put(id, this); } js("conn", d.a, auto ? "1" : "", ""); }
  public static boolean any() { synchronized (all) { return !all.isEmpty(); } }
  void js(String op, String a, String b, String v) { Host.js("pcBt(" + id + "," + JSONObject.quote(op) + "," + JSONObject.quote(a) + "," + JSONObject.quote(b) + "," + JSONObject.quote(v) + ")"); }
  public static void event(JSONObject j) {
    BluetoothGatt g; synchronized (all) { g = all.get(j.getInt("i")); } if (g == null || g.closed) return; String e = j.getString("e"); int s = j.optInt("s"); BluetoothGattCharacteristic c = null; if (j.has("c")) for (BluetoothGattService x : g.sv.values()) if (x.ch.containsKey(j.getString("c"))) c = x.ch.get(j.getString("c")); if (j.has("v") && c != null) c.v = Base64.getDecoder().decode(j.getString("v"));
    switch (e) { case "on": g.cb.onConnectionStateChange(g, 0, STATE_CONNECTED); break; case "off": g.cb.onConnectionStateChange(g, s, STATE_DISCONNECTED); break;
      case "svc": { JSONArray l = j.getJSONArray("l"); for (int i = 0; i < l.length(); i++) { JSONArray q = l.getJSONArray(i); BluetoothGattService x = g.sv.computeIfAbsent(q.getString(0), k -> new BluetoothGattService()); x.ch.put(q.getString(1), new BluetoothGattCharacteristic(UUID.fromString(q.getString(1)), q.getInt(2))); } g.cb.onServicesDiscovered(g, s); break; }
      case "desc": if (c != null) g.cb.onDescriptorWrite(g, c.d, s); break; case "read": if (c != null) g.cb.onCharacteristicRead(g, c, s); break; case "write": if (c != null) g.cb.onCharacteristicWrite(g, c, s); break; case "chg": if (c != null) g.cb.onCharacteristicChanged(g, c); break; }
  }
  public List<BluetoothGattService> getServices() { return new ArrayList<>(sv.values()); }
  public void close() { if (closed) return; closed = true; synchronized (all) { all.remove(id); } js("close", "", "", ""); } public void disconnect() { js("disc", "", "", ""); } public boolean discoverServices() { js("svc", "", "", ""); return true; } public BluetoothDevice getDevice() { return dev; } public BluetoothGattService getService(UUID u) { return sv.get(u.toString()); }
  public boolean readCharacteristic(BluetoothGattCharacteristic c) { js("read", c.u.toString(), "", ""); return true; } public boolean requestMtu(int m) { return false; } public boolean setCharacteristicNotification(BluetoothGattCharacteristic c, boolean b) { return true; }
  public boolean writeCharacteristic(BluetoothGattCharacteristic c) { js("write", c.u.toString(), c.type == BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE ? "n" : "", Base64.getEncoder().encodeToString(c.v)); return true; } public boolean writeDescriptor(BluetoothGattDescriptor d) { js("desc", d.c.u.toString(), "", ""); return true; }
}
