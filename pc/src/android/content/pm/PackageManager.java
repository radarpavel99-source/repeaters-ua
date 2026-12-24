package android.content.pm;

import ua.ham.repeaters.pc.Host;

public class PackageManager { public static final int PERMISSION_GRANTED = 0, PERMISSION_DENIED = -1; public PackageInfo getPackageInfo(String n, int f) { PackageInfo p = new PackageInfo(); p.versionName = Host.version(); return p; } public boolean hasSystemFeature(String s) { return s.contains("usb"); } public boolean canRequestPackageInstalls() { return true; } }
