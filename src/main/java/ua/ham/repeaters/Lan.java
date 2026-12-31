// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

/**
 * Телефон і ПК у домашній мережі: приймач RTL-SDR для іншого пристрою (протокол rtl_tcp) і передавання копії даних.
 * Копію застосунок шифрує кодом ще до передавання. Приймаємо з'єднання лише з приватних адрес.
 */
class Lan {
  interface Cb { void found(String kind, String host, int port, String name); void state(String kind, int s, String m); void data(String t); }
  static final int UDP = Integer.getInteger("repeaters.lan", 47311); final Cb cb; final String name; ServerSocket sdrS, dataS; volatile Tap tap; volatile int find; volatile Thread ann;
  Lan(String name, Cb c) { this.name = name; cb = c; }
  static boolean home(InetAddress a) { return a.isSiteLocalAddress() || a.isLoopbackAddress() || a.isLinkLocalAddress(); }
  static List<InetAddress[]> nets() { List<InetAddress[]> l = new ArrayList<>(); try { for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) if (n.isUp()) for (InterfaceAddress a : n.getInterfaceAddresses()) if (a.getAddress() instanceof Inet4Address && home(a.getAddress())) l.add(new InetAddress[]{a.getAddress(), a.getAddress().isLoopbackAddress() && Boolean.getBoolean("repeaters.lo") ? InetAddress.getByName("127.255.255.255") : a.getBroadcast()}); } catch (Exception ignored) {} return l; }
  static String ips() { StringBuilder s = new StringBuilder(); for (InetAddress[] a : nets()) if (!a[0].isLoopbackAddress() && !a[0].isLinkLocalAddress()) s.append(s.length() > 0 ? ", " : "").append(a[0].getHostAddress()); return s.toString(); }

  // ---------- приймач для іншого пристрою ----------
  /** Один слухач: блоки йдуть йому, а його команди — приймачу. */
  static class Tap { final ArrayDeque<byte[]> q = new ArrayDeque<>(); volatile boolean on = true; synchronized void put(byte[] b) { if (q.size() > 60) q.clear(); q.add(b); notifyAll(); } synchronized byte[] get() throws InterruptedException { while (on && q.isEmpty()) wait(500); return q.poll(); } }
  synchronized void share(SdrLink l, int port) {
    stopShare(); if (l.dev == null) { cb.state("sdr", 0, "Спершу підключіть приймач до цього пристрою."); return; } final ServerSocket ss; try { ss = new ServerSocket(); ss.setReuseAddress(true); ss.bind(new InetSocketAddress(port)); } catch (IOException e) { cb.state("sdr", 0, "Порт " + port + " зайнятий іншою програмою."); return; } sdrS = ss; announce(); cb.state("sdr", 1, "Чекаю на інший пристрій. Адреса: " + ips() + ", порт " + port);
    new Thread(() -> { while (!ss.isClosed()) try (Socket s = ss.accept()) { if (!home(s.getInetAddress())) continue; serve(l, s); if (!ss.isClosed()) cb.state("sdr", 1, "Чекаю на інший пристрій. Адреса: " + ips() + ", порт " + port); } catch (IOException ignored) {} }, "lan-sdr").start();
  }
  void serve(SdrLink l, Socket s) throws IOException {
    s.setTcpNoDelay(true); s.setSendBufferSize(1 << 18); RtlUsb d = l.dev; if (d == null) return; String m = d.model(); OutputStream o = s.getOutputStream(); o.write(new byte[]{'R', 'T', 'L', '0', 'U', (byte) (m.contains("V4") ? 4 : m.contains("V3") ? 3 : 0), 0, (byte) (m.contains("V4") ? 6 : 5), 0, 0, 0, 29}); o.flush();
    final Tap t = new Tap(); l.tap = tap = t; cb.state("sdr", 2, "Приймач слухає " + s.getInetAddress().getHostAddress());
    Thread w = new Thread(() -> { try { while (t.on) { byte[] b = t.get(); if (l.dev != d) break; if (b != null) o.write(b); } t.on = false; } catch (Exception e) { t.on = false; } try { s.close(); } catch (IOException ignored) {} }, "lan-out"); w.start();
    try { DataInputStream in = new DataInputStream(s.getInputStream()); while (t.on) { int c = in.readUnsignedByte(), v = in.readInt(); if (c >= 1 && c <= 9) l.cmd(c, v); } } catch (IOException ignored) {} finally { t.on = false; if (l.tap == t) l.tap = null; tap = null; l.back(); }
  }
  synchronized void stopShare() { Tap t = tap; if (t != null) t.on = false; if (sdrS != null) { try { sdrS.close(); } catch (IOException ignored) {} sdrS = null; cb.state("sdr", 0, ""); } }

  // ---------- копія даних ----------
  synchronized void offer(String text) {
    stopOffer(); final byte[] b = text.getBytes(StandardCharsets.UTF_8); final ServerSocket ss; try { ss = new ServerSocket(0); ss.setSoTimeout(300000); } catch (IOException e) { cb.state("data", 0, "Не вдалося відкрити з'єднання."); return; } dataS = ss; announce(); cb.state("data", 1, ips() + ":" + ss.getLocalPort());
    new Thread(() -> { boolean ok = false; while (!ok && !ss.isClosed()) try (Socket s = ss.accept()) { if (!home(s.getInetAddress())) continue; s.setSoTimeout(20000); DataInputStream in = new DataInputStream(s.getInputStream()); if (in.readInt() != 0x52505431) continue; DataOutputStream o = new DataOutputStream(new BufferedOutputStream(s.getOutputStream(), 65536)); o.writeInt(b.length); o.write(b); o.flush(); ok = in.read() == 1; } catch (SocketTimeoutException e) { if (!ss.isClosed()) cb.state("data", 0, "Час вийшов: за 5 хвилин ніхто не під'єднався."); break; } catch (IOException ignored) {}
      synchronized (this) { if (dataS == ss) dataS = null; } try { ss.close(); } catch (IOException ignored) {} if (ok) cb.state("data", 2, "Передано."); }, "lan-data").start();
  }
  synchronized void stopOffer() { if (dataS != null) { try { dataS.close(); } catch (IOException ignored) {} dataS = null; } }
  void get(String host, int port) {
    new Thread(() -> { try (Socket s = new Socket()) { InetAddress a = InetAddress.getByName(host); if (!home(a)) throw new IOException("це не домашня адреса"); s.connect(new InetSocketAddress(a, port), 5000); s.setSoTimeout(20000); DataOutputStream o = new DataOutputStream(s.getOutputStream()); o.writeInt(0x52505431); o.flush(); DataInputStream in = new DataInputStream(s.getInputStream()); int n = in.readInt(); if (n < 1 || n > 64 << 20) throw new IOException("дивна відповідь"); byte[] b = new byte[n]; in.readFully(b); o.write(1); o.flush(); cb.data(new String(b, StandardCharsets.UTF_8)); } catch (Exception e) { cb.state("get", 0, "Не вдалося отримати: " + e.getMessage()); } }, "lan-get").start();
  }

  // ---------- пошук у мережі ----------
  String hello(String k, int p) { return "RPT!|" + k + "|" + p + "|" + name; }
  /** Поки щось віддаємо, відповідаємо на пошук і самі нагадуємо про себе раз на 2 с. */
  synchronized void announce() {
    if (ann != null && ann.isAlive()) return; ann = new Thread(() -> { try (DatagramSocket u = sock()) { u.setSoTimeout(2000); byte[] b = new byte[200]; long last = 0; while (true) { ServerSocket a, d; synchronized (this) { a = sdrS; d = dataS; if (a == null && d == null) { ann = null; return; } } long t = System.currentTimeMillis(); if (t - last > 1900) { last = t; for (InetAddress[] n : nets()) if (n[1] != null) say(u, a, d, n[1], UDP); } DatagramPacket p = new DatagramPacket(b, b.length); try { u.receive(p); } catch (SocketTimeoutException e) { continue; } if (home(p.getAddress()) && new String(b, 0, p.getLength(), StandardCharsets.UTF_8).equals("RPT?")) say(u, a, d, p.getAddress(), p.getPort()); } } catch (IOException e) { synchronized (this) { ann = null; } } }, "lan-ann"); ann.setDaemon(true); ann.start();
  }
  static DatagramSocket sock() throws IOException { DatagramSocket u = new DatagramSocket(null); u.setReuseAddress(true); u.setBroadcast(true); u.bind(new InetSocketAddress(UDP)); return u; }
  void say(DatagramSocket u, ServerSocket a, ServerSocket d, InetAddress to, int port) { for (int i = 0; i < 2; i++) { ServerSocket s = i == 0 ? a : d; if (s == null) continue; byte[] m = hello(i == 0 ? "sdr" : "data", s.getLocalPort()).getBytes(StandardCharsets.UTF_8); try { u.send(new DatagramPacket(m, m.length, to, port)); } catch (IOException ignored) {} } }
  /** Шукає 8 секунд; found може прийти кілька разів. */
  void find() {
    final int my = ++find; for (int k = 0; k < 2; k++) { final boolean fix = k == 0; Thread t = new Thread(() -> { try (DatagramSocket u = fix ? sock() : new DatagramSocket()) { u.setBroadcast(true); u.setSoTimeout(700); byte[] q = "RPT?".getBytes(), b = new byte[300]; long end = System.currentTimeMillis() + 8000, last = 0; while (find == my && System.currentTimeMillis() < end) { if (System.currentTimeMillis() - last > 1500) { last = System.currentTimeMillis(); for (InetAddress[] n : nets()) if (n[1] != null) try { u.send(new DatagramPacket(q, q.length, n[1], UDP)); } catch (IOException ignored) {} } DatagramPacket p = new DatagramPacket(b, b.length); try { u.receive(p); } catch (SocketTimeoutException e) { continue; } String[] s = new String(b, 0, p.getLength(), StandardCharsets.UTF_8).split("\\|", 4); if (s.length < 4 || !s[0].equals("RPT!") || !s[1].matches("sdr|data|rot") || !s[2].matches("\\d{1,5}") || !home(p.getAddress()) || mine(p.getAddress(), Integer.parseInt(s[2]))) continue; cb.found(s[1], p.getAddress().getHostAddress(), Integer.parseInt(s[2]), s[3].replaceAll("[^\\p{L}\\p{N} ._()-]", "")); } } catch (IOException ignored) {} if (!fix && find == my) cb.state("find", 0, ""); }, "lan-find"); t.setDaemon(true); t.start(); }
  }
  synchronized boolean mine(InetAddress a, int p) { boolean l = false; for (InetAddress[] n : nets()) l |= n[0].equals(a); return l && (sdrS != null && sdrS.getLocalPort() == p || dataS != null && dataS.getLocalPort() == p); }
  void close() { stopShare(); stopOffer(); find++; }
}
