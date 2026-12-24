package android.hardware.usb;

import java.nio.ByteBuffer;
import org.usb4java.*;

public class UsbRequest {
  UsbDeviceConnection c; UsbEndpoint e; Transfer t; Object data; volatile boolean ok; ByteBuffer b;
  final TransferCallback cb = x -> { int s = x.status(); ok = s == LibUsb.TRANSFER_COMPLETED; b.position(Math.min(b.capacity(), x.actualLength())); c.done.add(this); c.wait.decrementAndGet(); };
  public boolean initialize(UsbDeviceConnection c, UsbEndpoint e) { this.c = c; this.e = e; t = LibUsb.allocTransfer(); if (t != null) c.all.add(this); return t != null; } public void setClientData(Object o) { data = o; } public Object getClientData() { return data; }
  public boolean queue(ByteBuffer q) { if (c.closed) return false; b = q; b.clear(); LibUsb.fillBulkTransfer(t, c.h, (byte) e.a, q, cb, null, 0); c.wait.incrementAndGet(); int r = LibUsb.submitTransfer(t); if (r != 0) c.wait.decrementAndGet(); return r == 0; } public boolean queue(ByteBuffer q, int n) { return queue(q); }
  public boolean cancel() { return !c.closed && LibUsb.cancelTransfer(t) == 0; } void free() { if (t != null) { LibUsb.freeTransfer(t); t = null; } } public void close() {}
}
