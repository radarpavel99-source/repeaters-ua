package android.hardware.usb;

import android.app.PendingIntent;
import com.fazecast.jSerialComm.SerialPort;
import java.nio.ByteBuffer;
import java.util.*;
import org.usb4java.*;
import ua.ham.repeaters.pc.Host;

public class UsbManager {
  static { ua.ham.repeaters.pc.Natives.serial(); }
  public static final String EXTRA_PERMISSION_GRANTED = "ok", ACTION_USB_DEVICE_ATTACHED = "usb+"; static org.usb4java.Context ctx; static String bad; final Map<String, UsbDevice> known = new HashMap<>();
  public static synchronized boolean lib() { if (ctx == null && bad == null) try { ua.ham.repeaters.pc.Natives.usb(); org.usb4java.Context c = new org.usb4java.Context(); int r = LibUsb.init(c); if (r != 0) bad = LibUsb.errorName(r); else ctx = c; } catch (Throwable t) { bad = "" + t; Host.log(t); } return ctx != null; }
  /** Обраний у вікні COM-порт іде першим: програма бере саме його. */
  public static List<SerialPort> ports() { List<SerialPort> l = new ArrayList<>(); for (SerialPort p : SerialPort.getCommPorts()) if (p.getVendorID() > 0) l.add(p); String w = Host.port; l.sort(Comparator.comparing((SerialPort p) -> !p.getSystemPortName().equals(w)).thenComparing(SerialPort::getSystemPortName)); return l; }
  public synchronized HashMap<String, UsbDevice> getDeviceList() {
    HashMap<String, UsbDevice> m = new LinkedHashMap<>(); try { for (SerialPort p : ports()) { UsbDevice d = new UsbDevice(p); m.put(d.name, d); } } catch (Throwable t) { Host.log(t); }
    if (lib()) { DeviceList l = new DeviceList(); if (LibUsb.getDeviceList(ctx, l) >= 0) try { for (Device d : l) { DeviceDescriptor s = new DeviceDescriptor(); if (LibUsb.getDeviceDescriptor(d, s) != 0) continue; int v = s.idVendor() & 0xffff, p = s.idProduct() & 0xffff; if (v != 0x0bda) continue; String n = "usb" + LibUsb.getBusNumber(d) + "-" + LibUsb.getDeviceAddress(d); UsbDevice u = known.get(n); if (u == null) { ByteBuffer b = s.getBuffer(); byte[] r = new byte[18]; for (int i = 0; i < 18; i++) r[i] = b.get(i); LibUsb.refDevice(d); known.put(n, u = new UsbDevice(d, v, p, r, n)); } m.put(n, u); } } finally { LibUsb.freeDeviceList(l, true); } }
    known.keySet().removeIf(k -> { if (m.containsKey(k)) return false; LibUsb.unrefDevice(known.get(k).usb); return true; }); return m;
  }
  public boolean hasPermission(UsbDevice d) { return true; } public void requestPermission(UsbDevice d, PendingIntent p) { p.i.putExtra(EXTRA_PERMISSION_GRANTED, true); p.fire(); }
  public UsbDeviceConnection openDevice(UsbDevice d) { if (d.serial != null) return new UsbDeviceConnection(d, null); DeviceHandle h = new DeviceHandle(); int r = LibUsb.open(d.usb, h); if (r != 0) { Host.log("libusb open: " + LibUsb.errorName(r)); if (r == LibUsb.ERROR_NOT_SUPPORTED || r == LibUsb.ERROR_NOT_FOUND || r == LibUsb.ERROR_ACCESS) Host.js("pcDriver&&pcDriver(" + (r != LibUsb.ERROR_ACCESS) + ")"); return null; } return new UsbDeviceConnection(d, h); }
}
