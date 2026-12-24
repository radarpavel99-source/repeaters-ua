package com.hoho.android.usbserial.driver;

import android.hardware.usb.*;
import java.util.*;

public class UsbSerialProber { public static UsbSerialProber getDefaultProber() { return new UsbSerialProber(); } public List<UsbSerialDriver> findAllDrivers(UsbManager m) { List<UsbSerialDriver> l = new ArrayList<>(); for (UsbDevice d : m.getDeviceList().values()) if (d.serial != null) l.add(d.getVendorId() == 0x1A86 ? new Ch34xSerialDriver(d) : d.getVendorId() == 0x10C4 ? new Cp21xxSerialDriver(d) : new CdcAcmSerialDriver(d)); return l; } }
