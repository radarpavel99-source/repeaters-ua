// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import android.hardware.usb.*;
import android.os.Build;
import java.nio.ByteBuffer;

/** USB-з'єднання телефона з приймачем RTL-SDR для {@link RtlUsb}. */
class RtlPort implements SdrLink.Usb {
  static final int N = 16, LEN = 16384;
  final UsbDeviceConnection c; final UsbInterface itf; UsbEndpoint ep; final UsbRequest[] rq = new UsbRequest[N]; final String man, prod; volatile boolean dead; ByteBuffer cur; UsbRequest curR;
  /** hard: після збою повертаємо пристрій у початковий стан. */
  RtlPort(UsbManager um, UsbDevice d, boolean hard) throws Exception {
    itf = d.getInterface(0); for (int i = 0; i < itf.getEndpointCount(); i++) { UsbEndpoint e = itf.getEndpoint(i); if (e.getType() == UsbConstants.USB_ENDPOINT_XFER_BULK && e.getDirection() == UsbConstants.USB_DIR_IN) ep = e; }
    if (ep == null) throw new Exception("немає каналу даних"); c = um.openDevice(d); if (c == null) throw new Exception("телефон не дав доступу"); if (hard) try { c.claimInterface(itf, true); c.releaseInterface(itf); c.setConfiguration(d.getConfiguration(0)); Thread.sleep(300); } catch (Exception ignored) {}
    boolean ok = c.claimInterface(itf, true); for (int i = 0; !ok && i < 5; i++) { Thread.sleep(300); ok = c.claimInterface(itf, true); } if (!ok) { c.close(); throw new Exception("його зайняла інша програма"); }
    man = str(d.getManufacturerName(), 14); prod = str(d.getProductName(), 15);
  }
  /** Назву не всі телефони читають самі, а за нею впізнаємо V4. */
  String str(String s, int at) {
    if (s != null && !s.isEmpty()) return s.trim(); byte[] r = c.getRawDescriptors(), b = new byte[255]; if (r == null || r.length <= at || r[at] == 0) return ""; int n = c.controlTransfer(0x80, 6, 0x300 | r[at] & 255, 0x409, b, 255, 500);
    return n < 4 ? "" : new String(b, 2, Math.min(n, b[0] & 255) - 2, java.nio.charset.StandardCharsets.UTF_16LE).trim();
  }
  public String man() { return man; } public String prod() { return prod; }
  public int ctl(int type, int value, int index, byte[] d, int len) { if (dead) return -1; long t = System.nanoTime(); int r = c.controlTransfer(type, 0, value & 0xffff, index, d, len, 300); if (r >= 0) slow = 0; else if (System.nanoTime() - t > 250000000L && ++slow >= 4) dead = true; return r; }
  int slow; // команд поспіль без відповіді: приймач завис
  boolean put(UsbRequest r) { ByteBuffer b = (ByteBuffer) r.getClientData(); b.clear(); return Build.VERSION.SDK_INT >= 26 ? r.queue(b) : r.queue(b, LEN); }
  public void start() { for (int i = 0; i < N; i++) { UsbRequest r = new UsbRequest(); if (!r.initialize(c, ep)) { dead = true; return; } r.setClientData(ByteBuffer.allocateDirect(LEN)); rq[i] = r; if (!put(r)) dead = true; } }
  /** Частину, що не вмістилася, віддаємо наступного разу: I та Q не можна зсунути. */
  public int read(byte[] o) {
    int n = 0, empty = 0; while (n < o.length) {
      if (dead) return -1;
      if (cur == null) {
        UsbRequest r; try { r = Build.VERSION.SDK_INT >= 26 ? c.requestWait(2000) : c.requestWait(); } catch (Exception e) { r = null; }
        if (r == null) { dead = true; return -1; } curR = r; cur = (ByteBuffer) r.getClientData(); cur.flip(); if (cur.remaining() == 0 && ++empty > 40) { dead = true; return -1; }
      }
      int k = Math.min(cur.remaining(), o.length - n); cur.get(o, n, k); n += k; if (cur.remaining() == 0) { cur = null; if (!put(curR)) dead = true; }
    } return n;
  }
  public void close() { dead = true; for (UsbRequest r : rq) if (r != null) try { r.cancel(); } catch (Exception ignored) {} try { c.releaseInterface(itf); } catch (Exception ignored) {} c.close(); for (UsbRequest r : rq) if (r != null) try { r.close(); } catch (Exception ignored) {} }
}
