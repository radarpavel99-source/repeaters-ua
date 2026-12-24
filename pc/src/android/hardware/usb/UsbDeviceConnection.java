package android.hardware.usb;

import java.nio.ByteBuffer;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import org.usb4java.*;

public class UsbDeviceConnection {
  final UsbDevice d; final DeviceHandle h; final LinkedBlockingQueue<UsbRequest> done = new LinkedBlockingQueue<>(); final AtomicInteger wait = new AtomicInteger(); final List<UsbRequest> all = Collections.synchronizedList(new ArrayList<>()); boolean closed;
  UsbDeviceConnection(UsbDevice d, DeviceHandle h) { this.d = d; this.h = h; }
  public byte[] getRawDescriptors() { return d.raw; } public boolean setConfiguration(UsbConfiguration c) { return h == null || LibUsb.resetDevice(h) == 0; }
  public boolean claimInterface(UsbInterface i, boolean f) { if (h == null) return true; LibUsb.setAutoDetachKernelDriver(h, true); return LibUsb.claimInterface(h, 0) == 0; } public boolean releaseInterface(UsbInterface i) { return h == null || LibUsb.releaseInterface(h, 0) == 0; }
  public int controlTransfer(int t, int r, int v, int i, byte[] b, int n, int ms) { if (closed) return -1; ByteBuffer q = ByteBuffer.allocateDirect(n); if ((t & 128) == 0 && n > 0) { q.put(b, 0, n); q.flip(); } int k = LibUsb.controlTransfer(h, (byte) t, (byte) r, (short) v, (short) i, q, ms); if (k > 0 && (t & 128) != 0) for (int j = 0; j < k; j++) b[j] = q.get(j); return k; }
  void pump(int ms) { LibUsb.handleEventsTimeout(UsbManager.ctx, ms * 1000L); }
  public UsbRequest requestWait(long ms) throws TimeoutException { long e = System.nanoTime() + ms * 1000000; while (true) { UsbRequest r = done.poll(); if (r != null) return r.ok ? r : null; if (closed || System.nanoTime() > e) throw new TimeoutException(); pump(100); } } public UsbRequest requestWait() { try { return requestWait(5000); } catch (TimeoutException e) { return null; } }
  /** Спершу чекаємо, доки libusb віддасть усі скасовані передачі: інакше пам'ять звільниться зарано. */
  public void close() { if (closed) return; if (h != null) { for (int i = 0; i < 40 && wait.get() > 0; i++) pump(50); boolean left = wait.get() > 0; closed = true; if (!left) { for (UsbRequest r : all) r.free(); LibUsb.close(h); } } closed = true; }
}
