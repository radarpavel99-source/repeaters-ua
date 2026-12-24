package com.hoho.android.usbserial.driver;

import android.hardware.usb.UsbDevice;
import java.util.*;

/** COM-порт замість драйвера USB: у Windows драйвер кабелю вже є в системі. */
public class UsbSerialDriver { final UsbDevice d; final UsbSerialPort p; public UsbSerialDriver(UsbDevice d) { this.d = d; p = new UsbSerialPort(d); } public UsbDevice getDevice() { return d; } public List<UsbSerialPort> getPorts() { return Collections.singletonList(p); } }
