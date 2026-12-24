package android.hardware.usb;

public class UsbEndpoint { final int a, t; UsbEndpoint(int a, int t) { this.a = a; this.t = t; } public int getDirection() { return a & 128; } public int getType() { return t & 3; } }
