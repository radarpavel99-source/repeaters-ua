package android.hardware.usb;

public class UsbInterface { final int c; final UsbEndpoint[] e; UsbInterface(int c, UsbEndpoint... e) { this.c = c; this.e = e; } public int getInterfaceClass() { return c; } public int getEndpointCount() { return e.length; } public UsbEndpoint getEndpoint(int i) { return e[i]; } }
