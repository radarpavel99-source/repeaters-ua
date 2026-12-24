package com.hoho.android.usbserial.driver;

import android.hardware.usb.*;
import com.fazecast.jSerialComm.SerialPort;
import java.io.IOException;

public class UsbSerialPort {
  public static final int STOPBITS_1 = 1, PARITY_NONE = 0; final SerialPort p; int to = -1; UsbSerialPort(UsbDevice d) { p = d.serial; }
  public void open(UsbDeviceConnection c) throws IOException { p.setFlowControl(SerialPort.FLOW_CONTROL_DISABLED); if (!p.openPort(0, 1 << 17, 1 << 16)) throw new IOException("порт " + p.getSystemPortName() + " зайнятий іншою програмою (CHIRP, Arduino IDE, браузер). Закрийте її"); to = -1; }
  public void setParameters(int b, int d, int s, int q) throws IOException { if (!p.setComPortParameters(b, d, SerialPort.ONE_STOP_BIT, SerialPort.NO_PARITY)) throw new IOException("порт не прийняв швидкість " + b); }
  public void setDTR(boolean v) throws IOException { if (!(v ? p.setDTR() : p.clearDTR())) throw new IOException("DTR"); } public void setRTS(boolean v) throws IOException { if (!(v ? p.setRTS() : p.clearRTS())) throw new IOException("RTS"); }
  public int read(byte[] b, int ms) throws IOException { if (!p.isOpen()) throw new IOException("Кабель від'єднано"); if (ms != to) { p.setComPortTimeouts(SerialPort.TIMEOUT_READ_SEMI_BLOCKING | SerialPort.TIMEOUT_WRITE_BLOCKING, Math.max(1, ms), 5000); to = ms; } int n = p.readBytes(b, b.length); if (n < 0) throw new IOException("Кабель від'єднано"); return n; }
  public void write(byte[] b, int ms) throws IOException { int o = 0; while (o < b.length) { int n = p.writeBytes(b, b.length - o, o); if (n <= 0) throw new IOException("Кабель від'єднано"); o += n; } } public boolean isOpen() { return p.isOpen(); } public void close() { p.closePort(); }
}
