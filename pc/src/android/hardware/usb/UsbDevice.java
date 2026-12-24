package android.hardware.usb;

import com.fazecast.jSerialComm.SerialPort;

/** Або COM-порт (serial), або пристрій libusb (приймач RTL-SDR). */
public class UsbDevice {
  public final SerialPort serial; final org.usb4java.Device usb; final int vid, pid; final byte[] raw; final String name; UsbInterface itf;
  public UsbDevice(SerialPort s) { serial = s; usb = null; vid = s.getVendorID(); pid = s.getProductID(); raw = null; name = s.getSystemPortName(); itf = new UsbInterface(vid == 0x1A86 || vid == 0x10C4 || vid == 0x0403 ? 255 : 2); }
  UsbDevice(org.usb4java.Device d, int v, int p, byte[] raw, String n) { serial = null; usb = d; vid = v; pid = p; this.raw = raw; name = n; itf = new UsbInterface(255, new UsbEndpoint(0x81, 2)); }
  public int getVendorId() { return vid; } public int getProductId() { return pid; } public String getDeviceName() { return name; } public String getProductName() { return serial == null ? null : serial.getDescriptivePortName(); } public String getManufacturerName() { return serial == null ? null : serial.getManufacturer(); } public int getInterfaceCount() { return 1; } public UsbInterface getInterface(int i) { return itf; } public UsbConfiguration getConfiguration(int i) { return null; }
  @Override public boolean equals(Object o) { return o instanceof UsbDevice && ((UsbDevice) o).name.equals(name); } @Override public int hashCode() { return name.hashCode(); }
}
