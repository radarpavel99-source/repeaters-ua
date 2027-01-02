// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.IntentFilter;
import android.hardware.usb.UsbDeviceConnection;
import android.hardware.usb.UsbManager;
import android.os.Build;
import com.hoho.android.usbserial.driver.*;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.File;
import java.io.IOException;
import java.io.FileOutputStream;
import java.nio.file.Files;
import java.util.List;

public class MainActivity extends Activity {
  private WebView web;
  private WebView printView;
  private volatile double headingDeg = -1;
  private android.hardware.SensorEventListener sensorListener;
  void startCompass() {
    if (sensorListener != null) return;
    android.hardware.SensorManager sm = (android.hardware.SensorManager) getSystemService(SENSOR_SERVICE);
    android.hardware.Sensor rv = sm.getDefaultSensor(android.hardware.Sensor.TYPE_ROTATION_VECTOR);
    if (rv == null) return;
    sensorListener = new android.hardware.SensorEventListener() {
      final float[] R = new float[9], o = new float[3];
      @Override public void onSensorChanged(android.hardware.SensorEvent e) {
        android.hardware.SensorManager.getRotationMatrixFromVector(R, e.values);
        android.hardware.SensorManager.getOrientation(R, o);
        headingDeg = (Math.toDegrees(o[0]) + 360) % 360;
      }
      @Override public void onAccuracyChanged(android.hardware.Sensor s, int a) {}
    };
    sm.registerListener(sensorListener, rv, android.hardware.SensorManager.SENSOR_DELAY_UI);
  }
  private android.speech.tts.TextToSpeech tts;
  private GeolocationPermissions.Callback geoCb;
  private String geoOrigin;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this); MeshService.ui = null; BtPair.ui = () -> MeshService.visible;
    BtPair.sys = () -> { try { startActivity(new Intent(android.provider.Settings.ACTION_BLUETOOTH_SETTINGS)); } catch (Exception e) { js("alert('Відкрийте налаштування телефона → Bluetooth і торкніться своєї плати.')"); } };
    BtPair.back = () -> { if (!MeshService.visible) try { startActivity(new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP)); } catch (Exception ignored) {} };
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setGeolocationEnabled(true);
    web.addJavascriptInterface(new Bridge(), "Android");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if ("tile.openstreetmap.org".equals(u.getHost())) return tile(u);
        if ("relief.local".equals(u.getHost())) return relief(u);
        return null;
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if ("file".equals(u.getScheme())) return false;
        startActivity(new Intent(Intent.ACTION_VIEW, u)); return true;
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onJsAlert(WebView v, String u, String m, android.webkit.JsResult r) { Ask.show(MainActivity.this, m, true, null, x -> r.confirm(), r::cancel); return true; }
      @Override public boolean onJsConfirm(WebView v, String u, String m, android.webkit.JsResult r) { Ask.show(MainActivity.this, m, false, null, x -> r.confirm(), r::cancel); return true; }
      @Override public boolean onJsPrompt(WebView v, String u, String m, String d, android.webkit.JsPromptResult r) { Ask.show(MainActivity.this, m, false, d == null ? "" : d, r::confirm, r::cancel); return true; }
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (fileCb != null) fileCb.onReceiveValue(null);
        fileCb = cb;
        Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
        try { startActivityForResult(i, 7); } catch (Exception e) { fileCb = null; return false; }
        return true;
      }
      @Override public void onPermissionRequest(android.webkit.PermissionRequest req) {
        boolean audio = java.util.Arrays.asList(req.getResources()).contains(android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE);
        if (!audio) { req.deny(); return; }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) { req.grant(new String[]{android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE}); return; }
        pendingAudio = req;
        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 4);
      }
      @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) { cb.invoke(origin, true, false); return; }
        geoCb = cb; geoOrigin = origin;
        requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, 1);
      }
    });
    setContentView(web);
    sdrPlug = b == null && sdrPlugIn(getIntent()); live = this; if (getIntent() != null && getIntent().getStringExtra("air") != null) AirAlarm.pending = getIntent().getStringExtra("air");
    String t0 = getIntent() != null ? getIntent().getStringExtra("tab") : null;
    web.loadUrl("file:///android_asset/index.html" + (t0 != null ? "#" + t0 + (getIntent().getStringExtra("chat") != null ? "=" + getIntent().getStringExtra("chat") : "") : ""));
    tts = new android.speech.tts.TextToSpeech(this, st -> { if (st == android.speech.tts.TextToSpeech.SUCCESS) tts.setLanguage(new java.util.Locale("uk", "UA")); });
    Reminders.createChannel(this); if (AlertService.want(this)) AlertService.begin(this);
  }

  @Override public void onRequestPermissionsResult(int c, String[] p, int[] r) {
    if (c == 2) return;
    if (c == 4) { if (pendingAudio != null) { if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) pendingAudio.grant(new String[]{android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE}); else pendingAudio.deny(); pendingAudio = null; } return; }
    if (c == 3) { if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) CheckIn.schedule(this); web.evaluateJavascript("checkinPerm(" + (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) + ")", null); return; }
    if (geoCb != null) { geoCb.invoke(geoOrigin, r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED, false); geoCb = null; }
  }

  @Override public void onBackPressed() {
    web.evaluateJavascript("goBack()", v -> { if (!"true".equals(v)) MainActivity.super.onBackPressed(); });
  }

  private static final String ACTION_USB = "ua.ham.repeaters.USB_PERMISSION";
  private volatile boolean busy, rssiOn, scrOn, meshOn, termOn, termRst, espStop;
  private final java.util.concurrent.ConcurrentLinkedQueue<byte[]> termQ = new java.util.concurrent.ConcurrentLinkedQueue<>();
  static volatile MainActivity live;
  void js(String s) { runOnUiThread(() -> web.evaluateJavascript(s, null)); }
  private final java.util.concurrent.ConcurrentLinkedQueue<byte[]> meshQ = new java.util.concurrent.ConcurrentLinkedQueue<>();

  void updMsg(String m) {
    runOnUiThread(() -> web.evaluateJavascript("updMsg(" + JSONObject.quote(m) + ")", null));
  }

  void msg(String m, boolean done) {
    runOnUiThread(() -> web.evaluateJavascript("radioMsg(" + JSONObject.quote(m) + "," + done + ")", null));
  }

  /** Незнайома прошивка: питаємо користувача перед записом (викликається з робочого потоку). */
  boolean askUnknown(String fw) throws InterruptedException {
    final boolean[] yes = {false}; final java.util.concurrent.CountDownLatch l = new java.util.concurrent.CountDownLatch(1);
    runOnUiThread(() -> {
      try {
        new android.app.AlertDialog.Builder(this).setTitle("Незнайома прошивка")
          .setMessage("Прошивка «" + fw + "» застосунку невідома. Запис піде за стандартною розміткою пам'яті. Якщо в цій прошивці розмітка інша, канали чи налаштування можуть зіпсуватися.\n\nПеред записом буде збережено резервну копію. Записувати?")
          .setPositiveButton("Записати", (d, w) -> yes[0] = true).setNegativeButton("Скасувати", null)
          .setOnDismissListener(d -> l.countDown()).show();
      } catch (Exception e) { l.countDown(); }
    });
    return l.await(120, java.util.concurrent.TimeUnit.SECONDS) && yes[0];
  }
  File[] calFiles() {
    File[] l = getExternalFilesDir(null).listFiles((d, n) -> n.startsWith("calib_") && n.endsWith(".bin"));
    if (l == null) return new File[0];
    java.util.Arrays.sort(l, (a, b) -> Long.compare(b.lastModified(), a.lastModified())); return l;
  }
  static boolean sameCal(byte[] a, byte[] b) {
    if (a.length < UvK1.CAL_LEN || b.length < UvK1.CAL_LEN) return false;
    for (int i = 0; i < UvK1.CAL_LEN; i++) if (a[i] != b[i]) return false; return true;
  }
  /** Читає калібрування двічі, звіряє й кладе в окремий файл. */
  String calSave(UvK1 r, String fw) throws Exception {
    byte[] a = r.readCal(), b = r.readCal();
    if (!java.util.Arrays.equals(a, b)) throw new Exception("Два читання калібрування не збіглися: поганий контакт кабелю. Копію не збережено");
    String bad = UvK1.badCal(a);
    if (bad != null) throw new Exception("Те, що віддала рація, не схоже на калібрування: " + bad + ". Копію не збережено");
    for (File f : calFiles()) if (sameCal(a, Files.readAllBytes(f.toPath()))) { f.setLastModified(System.currentTimeMillis()); return f.getName(); }
    File f = new File(getExternalFilesDir(null), "calib_" + new java.text.SimpleDateFormat("yyyyMMdd_HHmmss", java.util.Locale.US).format(new java.util.Date()) + ".bin");
    try (FileOutputStream o = new FileOutputStream(f)) { o.write(a); }
    if (!java.util.Arrays.equals(a, Files.readAllBytes(f.toPath()))) { f.delete(); throw new Exception("Файл копії записався з помилкою. Перевірте вільне місце в телефоні"); }
    return f.getName();
  }
  void calOp(UvK1 r, String op, String fw, String json) throws Exception {
    if (op.equals("cal")) {
      String n = calSave(r, fw); js("calDone(" + JSONObject.quote(n) + ")");
      msg("Готово: калібрування прочитано двічі, збіглося, збережено у " + n, true); return;
    }
    if (op.equals("check")) {
      JSONObject o = new JSONObject().put("fw", fw).put("layout", r.layout);
      byte[] c = r.readCal(); String bad = UvK1.badCal(c); o.put("cal", bad == null ? "" : bad);
      boolean same = false; int n = 0; for (File f : calFiles()) { n++; same |= sameCal(c, Files.readAllBytes(f.toPath())); }
      o.put("calCopies", n).put("calSame", same);
      int[] b = r.battery(); if (b != null) o.put("batt", b[0]);
      int ch = 0; for (int a = 0; a < 0x0C80; a += 0x80) { byte[] m = r.readMem(a, 0x80); for (int k = 0; k < 0x80; k += 16) if ((m[k] & 0xff) != 0xff) ch++; }
      o.put("ch", ch); js("radioCheck(" + JSONObject.quote(o.toString()) + ")");
      msg("Рацію перевірено.", true); return;
    }
    File src = null; for (File f : calFiles()) if (f.getName().equals(json)) src = f;
    if (src == null) throw new Exception("Копію калібрування не знайдено");
    byte[] c = Files.readAllBytes(src.toPath()); String bad = UvK1.badCal(c);
    if (bad != null) throw new Exception("Копія не схожа на калібрування: " + bad + ". Нічого не записано");
    byte[] cur = r.readCal();
    if (sameCal(cur, c)) { msg("Калібрування в рації вже таке саме, як у копії. Записувати нічого.", true); return; }
    File keep = new File(getExternalFilesDir(null), "calib_before_" + System.currentTimeMillis() + ".bin");
    try (FileOutputStream o = new FileOutputStream(keep)) { o.write(cur); }
    msg("Те, що зараз у рації, збережено у " + keep.getName() + ". Записую калібрування…", false);
    r.writeCal(c); r.reset();
    msg("Готово: калібрування відновлено й перевірено читанням. Рація перезавантажується.", true);
  }
  volatile byte[] appFile;
  void appOp(UvK1 r, String op, String fw, String json) throws Exception {
    AppPool p = new AppPool(r, s -> msg(s, false)); p.old = fw != null && fw.toLowerCase().contains("gogu"); p.scan(); String done;
    if (op.equals("appput")) { byte[] f = appFile; if (f == null) throw new Exception("Файл застосунку не завантажено"); int n = p.install(f); p.scan(); done = "Готово: «" + AppPool.str(f, 20) + "» у місці " + (n + 1) + ". Запуск на рації: F, потім 7."; }
    else if (op.equals("appdel")) { JSONObject o = new JSONObject(json); p.remove(o.getInt("slot"), o.getString("name")); p.scan(); done = "Готово: «" + o.getString("name") + "» видалено."; }
    else done = "У рації застосунків: " + p.apps.size() + ".";
    JSONArray a = new JSONArray(); for (AppPool.App x : p.apps.values()) a.put(new JSONObject().put("slot", x.slot).put("name", x.name()).put("ver", x.version()).put("st", x.st).put("err", x.st == 0 ? "" : AppPool.st(x.st)));
    js("appList(" + JSONObject.quote(new JSONObject().put("fw", fw).put("pool", p.pool).put("slots", p.slots).put("free", p.free()).put("apps", a).toString()) + ")"); msg(done, true);
  }
  String fullBackup(UvK1 r) throws Exception {
    byte[] m = new byte[UvK1.PROG_SIZE];
    for (int a = 0; a < m.length; a += UvK1.BLOCK) { System.arraycopy(r.readMem(a, UvK1.BLOCK), 0, m, a, UvK1.BLOCK); msg("Резервна копія… " + (a * 100 / m.length) + "%", false); }
    File f = new File(getExternalFilesDir(null), "uvk1_backup_" + System.currentTimeMillis() + ".bin");
    try (FileOutputStream o = new FileOutputStream(f)) { o.write(m); }
    return f.getName();
  }
  MeshLink mesh() { return MeshService.link(this); }
  void meshOff() { meshOn = false; }
  @Override protected void onResume() { super.onResume(); MeshService.visible = true; }
  @Override protected void onPause() { MeshService.visible = false; super.onPause(); }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); if (sdrPlugIn(i)) { if (sdrK.want) sdrK.plugged(); else js("sdrPlug()"); } if (i.getStringExtra("air") != null) { AirAlarm.pending = ""; js("airFire(" + JSONObject.quote(i.getStringExtra("air")) + ")"); } if ("al".equals(i.getStringExtra("tab"))) js("openAl()"); if ("mesh".equals(i.getStringExtra("tab"))) js("openMesh(" + (i.getStringExtra("chat") == null ? "" : JSONObject.quote(i.getStringExtra("chat"))) + ")"); }
  @Override protected void onDestroy() {
    if (live == this) live = null;
    if (MeshService.ui == this) MeshService.ui = null;
    if (meshOn) { meshOn = false; MeshService.end(this); }
    termOn = false; atsOn = false; if (atsL != null) atsL.stop(); mcOn = false; if (mcL != null) mcL.stop(); sdrK.stop(); sdrH.removeCallbacks(sdrTick); if (sdrAsk != null) unregisterReceiver(sdrAsk); SdrService.end(this); if (lanL != null) lanL.close(); sdrX.shutdown(); if (sdrL != null) sdrL.stop(); if (sdrA != null) try { sdrA.release(); } catch (Exception ignored) {} if (sdrRc != null) sdrRc.stop(); if (sdrMp != null) sdrMp.release(); super.onDestroy();
  }
  void notePerm() { if (Build.VERSION.SDK_INT >= 33 && MeshService.bg(this) && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) runOnUiThread(() -> requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 2)); }
  File espDir() { File d = new File(getExternalFilesDir(null), "esp"); d.mkdirs(); return d; }
  File espFile(String n) { if (!n.matches("[A-Za-z0-9._-]{1,80}\\.bin") || n.contains("..")) throw new IllegalArgumentException("Хибна назва файлу"); return new File(espDir(), n); }
  static String sha256(byte[] b) throws Exception { StringBuilder s = new StringBuilder(); for (byte x : java.security.MessageDigest.getInstance("SHA-256").digest(b)) s.append(String.format("%02x", x & 255)); return s.toString(); }
  void stubUp(EspFlasher f, boolean quick) throws Exception {
    byte[] sj; try (java.io.InputStream in = getAssets().open("stub_s3.json")) { java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream(); byte[] b = new byte[8192]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); sj = o.toByteArray(); }
    JSONObject s = new JSONObject(new String(sj, "UTF-8")); f.stub(android.util.Base64.decode(s.getString("text"), 0), s.getLong("text_start"), android.util.Base64.decode(s.getString("data"), 0), s.getLong("data_start"), s.getLong("entry")); if (quick) f.fast2(460800);
  }
  volatile FwPack fwPack; volatile List<FwPack.Opt> fwOpts; volatile String fwModel = "";
  String fwPlanJson(FwPack p) throws Exception {
    List<FwPack.Opt> l = p.plan(); fwOpts = l; JSONArray a = new JSONArray(), b = new JSONArray(p.bad);
    for (FwPack.Opt o : l) { int n = 0; for (FwPack.Part q : o.parts) n += q.d.length; a.put(new JSONObject().put("kind", o.kind).put("from", FwPack.base(o.from)).put("date", o.date).put("psram", o.psram).put("mb", o.needMb).put("chip", o.chip).put("warn", o.warn).put("size", n)); }
    return new JSONObject().put("opts", a).put("bad", b).toString();
  }
  /** Файли прошивки рації (.bin, зокрема з архіву). */
  static String fwBinsJson(FwPack p) throws Exception { JSONArray a = new JSONArray(); for (java.util.Map.Entry<String, byte[]> e : p.files.entrySet()) if (e.getValue().length <= 300 << 10) a.put(new JSONObject().put("n", FwPack.base(e.getKey())).put("b64", android.util.Base64.encodeToString(e.getValue(), android.util.Base64.NO_WRAP))); return a.toString(); }
  final java.util.concurrent.ExecutorService sdrX = java.util.concurrent.Executors.newSingleThreadExecutor();
  SdrLink sdrL; android.media.AudioTrack sdrA;
  static String hex(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) s.append(Character.forDigit(x >> 4 & 15, 16)).append(Character.forDigit(x & 15, 16)); return s.toString(); }
  volatile boolean sdrAuto, sdrPcm, sdrMute; SdrRec sdrRc; android.media.MediaPlayer sdrMp;
  synchronized SdrRec rec() { if (sdrRc == null) sdrRc = new SdrRec(new File(getFilesDir(), "sdr")); return sdrRc; }
  // ---------- знімки Meteor: пакети одного проходу лежать в одному файлі ----------
  File satDir() { return new File(getFilesDir(), "sat"); }
  File satFile(String n) { return n.matches("sat_[0-9_]+\\.lrpt") ? new File(satDir(), n) : null; }
  /** Файл з'являється лише з першим прийнятим пакетом; після короткого обриву пишемо в той самий. */
  java.io.OutputStream satOutS() {
    return new java.io.OutputStream() {
      java.io.OutputStream o; File f;
      @Override public void write(int b) throws java.io.IOException { write(new byte[]{(byte) b}, 0, 1); }
      @Override public void write(byte[] b, int s, int l) throws java.io.IOException {
        if (o == null) { File d = satDir(); d.mkdirs(); long t = System.currentTimeMillis(); File[] a = d.listFiles(); if (a != null) for (File x : a) if (t - x.lastModified() < 480000 && x.length() < 12 << 20) f = x; if (f == null) f = new File(d, "sat_" + new java.text.SimpleDateFormat("yyyyMMdd_HHmmss", java.util.Locale.US).format(new java.util.Date(t)) + ".lrpt"); o = new java.io.BufferedOutputStream(new java.io.FileOutputStream(f, true), 32768); js("sdrMsg('lrf','" + f.getName() + "')"); }
        o.write(b, s, l);
      }
      @Override public void close() throws java.io.IOException { if (o != null) { o.close(); o = null; js("sdrMsg('lre','" + f.getName() + "')"); } }
    };
  }
  File sdrFile(String n) { return n.matches("sdr_[0-9A-Za-z_]+\\.wav") ? new File(rec().dir, n) : null; }
  // ---------- з'єднання з приймачем: сам відновлює, якщо пропало ----------
  final android.os.Handler sdrH = new android.os.Handler(android.os.Looper.getMainLooper()); String sdrHost = ""; int sdrPort; BroadcastReceiver sdrAsk;
  android.hardware.usb.UsbDevice sdrDev() { UsbManager um = (UsbManager) getSystemService(Context.USB_SERVICE); android.hardware.usb.UsbDevice d = null; try { for (android.hardware.usb.UsbDevice x : um.getDeviceList().values()) if (RtlUsb.known(x.getVendorId(), x.getProductId())) d = x; } catch (Exception ignored) {} return d; }
  void sdrSay(int s, String m) { js("sdrState(" + s + "," + JSONObject.quote(m) + ")"); }
  final Runnable sdrTick = () -> this.sdrK.tick();
  final SdrKeep sdrK = new SdrKeep(new SdrKeep.Env() {
    public int find() { android.hardware.usb.UsbDevice d = sdrDev(); return d == null ? 0 : ((UsbManager) getSystemService(Context.USB_SERVICE)).hasPermission(d) ? 2 : 1; }
    public String name() { android.hardware.usb.UsbDevice d = sdrDev(); return d == null ? "" : d.getDeviceName(); }
    public long now() { return android.os.SystemClock.elapsedRealtime(); }
    public void later(int ms) { sdrH.removeCallbacks(sdrTick); sdrH.postDelayed(sdrTick, ms); }
    public void say(int s, String m) {
      if (s == 0) { sdrH.removeCallbacks(sdrTick); SdrService.end(MainActivity.this); if (m.isEmpty()) m = ((UsbManager) getSystemService(Context.USB_SERVICE)).getDeviceList().isEmpty() ? "Приймача не видно. Вставте його через перехідник OTG. На деяких телефонах OTG вмикають у налаштуваннях." : "Підключено інший USB-пристрій, а не RTL-SDR."; } sdrSay(s, m);
    }
    public void ask() {
      UsbManager um = (UsbManager) getSystemService(Context.USB_SERVICE); android.hardware.usb.UsbDevice d = sdrDev(); if (d == null) return;
      if (sdrAsk == null) { sdrAsk = new BroadcastReceiver() { @Override public void onReceive(Context c, Intent i) { sdrK.granted(i.getBooleanExtra(UsbManager.EXTRA_PERMISSION_GRANTED, false)); } }; IntentFilter f = new IntentFilter(ACTION_USB + ".SDR"); if (Build.VERSION.SDK_INT >= 33) registerReceiver(sdrAsk, f, Context.RECEIVER_NOT_EXPORTED); else registerReceiver(sdrAsk, f); }
      um.requestPermission(d, PendingIntent.getBroadcast(MainActivity.this, 1, new Intent(ACTION_USB + ".SDR").setPackage(getPackageName()), Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0));
    }
    public void connect(boolean hard) {
      if (sdrK.net) { sdr().open(sdrHost, sdrPort); return; }
      final UsbManager um = (UsbManager) getSystemService(Context.USB_SERVICE); final android.hardware.usb.UsbDevice u = sdrDev();
      sdrX.execute(() -> { sdr().stop(); Thread t = sdr().usbT; if (t != null) try { t.join(6000); } catch (InterruptedException ignored) {} if (!sdrK.want) return; try { if (u == null) throw new Exception("пристрій зник"); sdr().openUsb(new RtlPort(um, u, hard)); } catch (Exception e) { sdrLost("Приймач не відкрився: " + e.getMessage() + ". Витягніть його й вставте знову."); } });
    }
  });
  void sdrLost(String m) { runOnUiThread(() -> sdrK.lost(m)); }
  void sdrBegin(boolean net) { runOnUiThread(() -> { sdrH.removeCallbacks(sdrTick); sdrK.start(net); }); }
  void sdrOff() { sdrK.want = false; runOnUiThread(() -> { sdrK.stop(); sdrH.removeCallbacks(sdrTick); SdrService.end(this); }); rec().stop(); new Thread(() -> { sdr().stop(); sdrSay(0, "Відключено."); }).start(); }
  static boolean sdrPlugIn(Intent i) { return i != null && UsbManager.ACTION_USB_DEVICE_ATTACHED.equals(i.getAction()); }
  volatile boolean sdrPlug;
  Lan lanL;
  synchronized Lan lan() {
    if (lanL == null) lanL = new Lan(Build.MODEL == null ? "Телефон" : Build.MODEL, new Lan.Cb() {
      public void found(String k, String h, int p, String n) { js("lanFound('" + k + "','" + h + "'," + p + "," + JSONObject.quote(n) + ")"); }
      public void state(String k, int s, String m) { js("lanState('" + k + "'," + s + "," + JSONObject.quote(m) + ")"); }
      public void data(String t) { js("lanData(" + JSONObject.quote(t) + ")"); }
    }); return lanL;
  }
  synchronized SdrLink sdr() {
    if (sdrL == null) sdrL = new SdrLink(new SdrLink.Cb() {
      String n(double v) { return String.format(java.util.Locale.US, "%.1f", v); }
      public void state(int s, String m) { if (s == 4) { sdrLost(m); return; } if (s == 0 || s == 3 && sdrK.had) return; if (s == 1) { runOnUiThread(() -> sdrK.up()); SdrService.begin(MainActivity.this); } sdrSay(s, m); if (s == 1) try { if (sdrA != null) sdrA.flush(); } catch (Exception ignored) {} }
      public void ax25(byte[] f) { js("sdrAx('" + hex(f) + "')"); }
      public void rs41(byte[] f) { js("sdrRs('" + hex(f) + "')"); }
      public void level(double f, double q, double d, int c) { js("sdrLvl(" + n(f) + "," + n(q) + "," + n(d) + "," + c + ")"); }
      public void spec(double a, double b, float[] v) { StringBuilder s = new StringBuilder("sdrSpec(" + n(a) + "," + n(b) + ",["); for (float x : v) s.append(Math.round(x)).append(','); js(s.append("])").toString()); }
      public void peaks(double[] f, double[] q) { if (f.length == 0) return; StringBuilder s = new StringBuilder("sdrPeaks(["); for (int i = 0; i < f.length; i++) s.append('[').append(n(f[i])).append(',').append(n(q[i])).append("],"); js(s.append("])").toString()); }
      public void hit(double f, double q, String m, boolean on) { if (sdrAuto) { if (on) rec().start(f, m); else { rec().stop(); rec().trim(); js("sdrRecs()"); } } js("sdrHit(" + n(f) + "," + n(q) + ",'" + m + "'," + on + ")"); }
      public void msg(String k, String v) { js("sdrMsg('" + k + "','" + v + "')"); }
      public java.io.OutputStream satOut() { return satOutS(); }
      public void wf(double c, byte[] w) { js("sdrWf(" + n(c) + ",'" + SdrDec.b64(w) + "')"); }
      public void pcm(short[] a, int n) {
        rec().put(a, n); if (sdrPcm) { byte[] b = new byte[2 * n]; for (int i = 0; i < n; i++) { b[2 * i] = (byte) a[i]; b[2 * i + 1] = (byte) (a[i] >> 8); } js("sdrPcm('" + SdrDec.b64(b) + "')"); } if (sdrMute) return;
        try {
          if (sdrA == null) { sdrA = new android.media.AudioTrack(new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_MEDIA).setContentType(android.media.AudioAttributes.CONTENT_TYPE_SPEECH).build(), new android.media.AudioFormat.Builder().setSampleRate(48000).setEncoding(android.media.AudioFormat.ENCODING_PCM_16BIT).setChannelMask(android.media.AudioFormat.CHANNEL_OUT_MONO).build(), 48000, android.media.AudioTrack.MODE_STREAM, android.media.AudioManager.AUDIO_SESSION_ID_GENERATE); sdrA.play(); }
          if (sdrA.write(a, 0, n, android.media.AudioTrack.WRITE_NON_BLOCKING) < 0) { sdrA.release(); sdrA = null; }
        } catch (Exception ignored) {}
      }
    });
    return sdrL;
  }
  volatile boolean mcOn; McLink mcL;
  McLink mc() {
    if (mcL == null) mcL = new McLink(getApplicationContext(), new AtsLink.Cb() {
      public void rx(byte[] b, int n) { js("mcRx(\"" + android.util.Base64.encodeToString(b, 0, n, android.util.Base64.NO_WRAP) + "\")"); }
      public void state(int s, String m) { js("mcState(" + s + "," + JSONObject.quote(m) + ")"); }
      public void found(String a, String n, int r) { js("mcFound(" + JSONObject.quote(a) + "," + JSONObject.quote(n) + "," + r + ")"); }
    });
    return mcL;
  }
  volatile boolean atsOn; AtsLink atsL;
  AtsLink ats() {
    if (atsL == null) atsL = new AtsLink(getApplicationContext(), new AtsLink.Cb() {
      public void rx(byte[] b, int n) { js("atsRx(\"" + android.util.Base64.encodeToString(b, 0, n, android.util.Base64.NO_WRAP) + "\")"); }
      public void state(int s, String m) { js("atsState(" + s + "," + JSONObject.quote(m) + ")"); }
      public void found(String a, String n, int r) { js("atsFound(" + JSONObject.quote(a) + "," + JSONObject.quote(n) + "," + r + ")"); }
    });
    return atsL;
  }
  boolean blePerm() {
    String[] need = Build.VERSION.SDK_INT >= 31 ? new String[]{"android.permission.BLUETOOTH_SCAN", "android.permission.BLUETOOTH_CONNECT"} : new String[]{Manifest.permission.ACCESS_FINE_LOCATION};
    for (String x : need) if (checkSelfPermission(x) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
      requestPermissions(need, 7);
      web.evaluateJavascript("meshState(2," + JSONObject.quote("Дозвольте доступ до пристроїв поруч (Bluetooth) і натисніть ще раз") + ")", null);
      return false;
    }
    return true;
  }
  private String meshPick;
  private void free(Runnable r, int n) { new android.os.Handler(getMainLooper()).postDelayed(() -> { if (busy && n > 0) free(r, n - 1); else r.run(); }, 200); }
  void radio(String op, String json, int start, boolean narrow, int power) {
    if (busy && meshOn && !op.equals("mesh")) { meshOn = false; free(() -> radio(op, json, start, narrow, power), 25); return; } // плата під'єдналася сама — поступається портом
    if (busy) { msg("Зачекайте: попередня операція ще триває", false); return; }
    final String pick = op.equals("mesh") ? meshPick : null; if (op.equals("mesh") && json == null) meshPick = null;
    UsbManager um = (UsbManager) getSystemService(Context.USB_SERVICE);
    List<UsbSerialDriver> ds = UsbSerialProber.getDefaultProber().findAllDrivers(um);
    if (ds.isEmpty()) {
      // Нові рації (UV-K1, UV-K5 V3/(8), K10) через USB-C можуть мати невідомий ідентифікатор: пробуємо як CDC-порт
      ds = new java.util.ArrayList<>();
      StringBuilder seen = new StringBuilder();
      for (android.hardware.usb.UsbDevice d : um.getDeviceList().values()) {
        seen.append(String.format(" %04X:%04X", d.getVendorId(), d.getProductId()));
        boolean cdc = false;
        for (int i = 0; i < d.getInterfaceCount(); i++) { int c = d.getInterface(i).getInterfaceClass(); if (c == 2 || c == 10) cdc = true; }
        if (cdc) ds.add(new com.hoho.android.usbserial.driver.CdcAcmSerialDriver(d));
        else if (d.getVendorId() == 0x1A86) ds.add(new com.hoho.android.usbserial.driver.Ch34xSerialDriver(d));
      }
      if (ds.isEmpty()) {
        msg(seen.length() == 0 ? "USB-пристрій не знайдено. Перевірте: OTG-перехідник, кабель саме для передачі даних (не лише зарядний), у налаштуваннях телефона увімкнено OTG, рація ввімкнена."
            : "Підключено невідомий USB-пристрій:" + seen + ". Надішліть ці цифри розробнику — додам підтримку.", true);
        return;
      }
    }
    UsbSerialDriver d0 = ds.get(0); if (pick != null) for (UsbSerialDriver x : ds) if (pick.equals(x.getDevice().getDeviceName())) d0 = x; final UsbSerialDriver drv = d0;
    if (!um.hasPermission(drv.getDevice())) {
      Intent pi = new Intent(ACTION_USB).setPackage(getPackageName());
      int fl = Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0;
      BroadcastReceiver r = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
          unregisterReceiver(this);
          if (i.getBooleanExtra(UsbManager.EXTRA_PERMISSION_GRANTED, false)) { meshPick = pick; radio(op, json, start, narrow, power); }
          else msg("Доступ до USB не надано", true);
        }
      };
      IntentFilter f = new IntentFilter(ACTION_USB);
      if (Build.VERSION.SDK_INT >= 33) registerReceiver(r, f, Context.RECEIVER_NOT_EXPORTED); else registerReceiver(r, f);
      um.requestPermission(drv.getDevice(), PendingIntent.getBroadcast(this, 0, pi, fl));
      msg("Дозвольте доступ до USB-кабелю", false);
      return;
    }
    busy = true;
    new Thread(() -> {
      UsbSerialPort port = drv.getPorts().get(0);
      try {
        UsbDeviceConnection conn = um.openDevice(drv.getDevice());
        port.open(conn);
        port.setParameters(op.equals("mesh") || op.equals("espflash") || op.equals("ats") || op.equals("mc") ? 115200 : op.equals("term") ? start : 38400, 8, UsbSerialPort.STOPBITS_1, UsbSerialPort.PARITY_NONE);
        try { port.setDTR(true); port.setRTS(true); } catch (Exception ignored) {}
        if (op.equals("ats")) {
          atsOn = true; termQ.clear(); byte[] rb = new byte[8192]; js("atsState(1,\"USB\")");
          while (atsOn) { byte[] w; while ((w = termQ.poll()) != null) port.write(w, 2000); int n = port.read(rb, 60); if (n > 0) js("atsRx(\"" + android.util.Base64.encodeToString(rb, 0, n, android.util.Base64.NO_WRAP) + "\")"); }
          return;
        }
        if (op.equals("mc")) {
          mcOn = true; termQ.clear(); byte[] rb = new byte[4096]; js("mcState(1,\"USB\")");
          while (mcOn) { byte[] w; while ((w = termQ.poll()) != null) port.write(w, 2000); int n = port.read(rb, 60); if (n > 0) js("mcRx(\"" + android.util.Base64.encodeToString(rb, 0, n, android.util.Base64.NO_WRAP) + "\")"); }
          return;
        }
        if (op.equals("term")) {
          termOn = true; termQ.clear(); termRst = false; byte[] rb = new byte[4096];
          js("termState(1)");
          while (termOn) {
            byte[] w; while ((w = termQ.poll()) != null) port.write(w, 2000);
            if (termRst) { // EN через RTS (ESP32), DTR — для Arduino
              termRst = false; port.setDTR(false); port.setRTS(true); Thread.sleep(120); port.setRTS(false); Thread.sleep(50); port.setDTR(true); port.setRTS(true);
            }
            int n = port.read(rb, 60); if (n > 0) js("termRx(\"" + android.util.Base64.encodeToString(rb, 0, n, android.util.Base64.NO_WRAP) + "\")");
          }
          return;
        }
        if (op.equals("espflash")) {
          espStop = false; JSONObject q = new JSONObject(json); JSONArray ps = q.getJSONArray("parts");
          byte[][] data = new byte[ps.length()][];
          for (int i = 0; i < data.length; i++) { // спершу все завантажуємо й перевіряємо, потім чіпаємо плату
            JSONObject x = ps.getJSONObject(i);
            if (x.has("copy")) data[i] = Files.readAllBytes(espFile(x.getString("copy")).toPath());
            else if (x.has("fill")) { data[i] = new byte[Math.min(x.getInt("fill"), 16 << 20)]; java.util.Arrays.fill(data[i], (byte) 0xFF); }
            else if (x.has("url")) { msg("Завантажую " + x.getString("name") + "…", false); data[i] = httpGet(x.getString("url")); }
            else data[i] = android.util.Base64.decode(x.getString("b64"), 0);
            if (x.has("md5") && !EspFlasher.md5(data[i]).equals(x.getString("md5"))) throw new Exception("Файл " + x.getString("name") + " завантажився пошкодженим. Спробуйте ще раз.");
            if (!x.optString("sha").isEmpty() && !sha256(data[i]).equals(x.getString("sha"))) throw new Exception("Файл " + x.getString("name") + " завантажився пошкодженим. Спробуйте ще раз.");
            if (espStop) throw new Exception("Зупинено");
          }
          boolean jtag = drv.getDevice().getVendorId() == 0x303A;
          EspFlasher.Io io = new EspFlasher.Io() {
            public void write(byte[] b) throws java.io.IOException { port.write(b, 5000); }
            public int read(byte[] b, int ms) throws java.io.IOException { return port.read(b, Math.max(ms, 10)); }
            public void dtr(boolean v) throws java.io.IOException { port.setDTR(v); }
            public void rts(boolean v) throws java.io.IOException { port.setRTS(v); }
            public void baud(int b) throws java.io.IOException { port.setParameters(b, 8, UsbSerialPort.STOPBITS_1, UsbSerialPort.PARITY_NONE); }
          };
          EspFlasher.Log lg = new EspFlasher.Log() {
            public void msg(String m) { MainActivity.this.msg(m, false); }
            public void progress(int pc, String w) { js("espProg(" + pc + "," + JSONObject.quote(w) + ")"); }
            public boolean stop() { return espStop; }
          };
          runOnUiThread(() -> getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON));
          try {
            for (int at = 0; ; at++) {
              EspFlasher f = new EspFlasher(io, lg, jtag);
              try {
                f.connect();
                if (q.has("chip") && q.getInt("chip") != f.chipId) throw new IllegalStateException("Обрана прошивка для іншого чипа, а підключено " + f.chip + ". Нічого не записано.");
                if (q.optInt("mb") > f.flashMb) throw new IllegalStateException("Прошивці потрібно " + q.getInt("mb") + " МБ пам'яті, а на платі " + f.flashMb + " МБ. Нічого не записано.");
                final String ps0 = f.psram(); js("espChip(" + JSONObject.quote(ps0) + "," + f.flashMb + "," + f.chipId + ")");
                if (q.has("probe")) { try { f.reboot(); } catch (java.io.IOException ignored) {} msg("✅ " + f.chip + ", флеш " + f.flashMb + " МБ, PSRAM: " + (ps0.isEmpty() ? "чип не повідомляє" : ps0.toUpperCase()), true); return; }
                if (q.has("plan")) {
                  FwPack.Opt o = fwOpts == null || q.getInt("plan") >= fwOpts.size() ? null : fwOpts.get(q.getInt("plan")); if (o == null) throw new IllegalStateException("Спершу виберіть файл прошивки.");
                  if (o.chip != f.chipId) throw new IllegalStateException("Прошивка для іншого чипа, а підключено " + f.chip + ". Нічого не записано.");
                  if (o.needMb > f.flashMb) throw new IllegalStateException("Прошивці потрібно " + o.needMb + " МБ пам'яті, а на пристрої " + f.flashMb + " МБ. Нічого не записано.");
                  if (!o.psram.isEmpty() && !ps0.isEmpty() && !o.psram.equals(ps0)) throw new IllegalStateException("Це варіант " + o.psram.toUpperCase() + ", а у вашому пристрої " + ps0.toUpperCase() + ". Візьміть інший файл. Нічого не записано.");
                  List<FwPack.Part> pl = o.parts;
                  if (o.kind.equals("app")) { // куди писати, каже таблиця розділів самого приймача
                    stubUp(f, at == 0); java.io.ByteArrayOutputStream tb = new java.io.ByteArrayOutputStream(); f.read(0x8000, 0x1000, tb);
                    try { pl = FwPack.place(o, tb.toByteArray()); } catch (java.io.IOException e) { throw new IllegalStateException(e.getMessage() + " Нічого не записано."); }
                    f = new EspFlasher(io, lg, jtag); f.connect();
                  }
                  if (at == 0 && !f.fast(460800)) { f = new EspFlasher(io, lg, jtag); f.connect(); }
                  if (q.optBoolean("wipe")) for (int[] w : o.wipe) { byte[] z = new byte[w[1]]; java.util.Arrays.fill(z, (byte) 0xFF); f.write(z, w[0], "Старі налаштування"); }
                  for (FwPack.Part x : pl) f.write(x.d, x.off, x.name);
                  f.reboot(); break;
                }
                if (at == 0 && !q.has("backup") && !f.fast(460800)) { msg("Висока швидкість не пішла — пишу на звичайній, це кілька хвилин.", false); f = new EspFlasher(io, lg, jtag); f.connect(); }
                if (q.has("backup")) {
                  if (f.chipId != 9) throw new IllegalStateException("Копія працює лише для ESP32-S3, а підключено " + f.chip + ".");
                  stubUp(f, at == 0);
                  File tmp = new File(espDir(), "read.tmp"), to = espFile(q.getString("backup")); try { f.readAll(tmp); if (!tmp.renameTo(to)) throw new java.io.IOException("Не вдалося зберегти копію"); } finally { tmp.delete(); }
                  try { f.reboot(); } catch (java.io.IOException ignored) {} js("espCopies()"); msg("✅ Копію прошивки збережено. Якщо пристрій не ввімкнувся сам, вимкніть і ввімкніть його.", true); return;
                }
                boolean tab = false, app = false; for (int i = 0; i < data.length; i++) { int o = ps.getJSONObject(i).getInt("off"); tab |= o <= 0x8000 && o + data[i].length > 0x8000; app |= o == 0x10000; }
                if (app && !tab && f.chipId == 9) { // лише програма: переконуємося, що там не меню мультипрошивки
                  stubUp(f, at == 0); java.io.ByteArrayOutputStream tb = new java.io.ByteArrayOutputStream(); f.read(0x8000, 0x1000, tb);
                  try { FwPack.notMulti(tb.toByteArray()); } catch (java.io.IOException e) { throw new IllegalStateException(e.getMessage() + " Нічого не записано."); }
                  f = new EspFlasher(io, lg, jtag); f.connect(); if (at == 0 && !f.fast(460800)) { f = new EspFlasher(io, lg, jtag); f.connect(); }
                }
                for (int i = 0; i < data.length; i++) f.write(data[i], ps.getJSONObject(i).getInt("off"), ps.getJSONObject(i).getString("name"));
                f.reboot(); break;
              } catch (java.io.IOException e) {
                if (espStop || at >= 1) throw e;
                msg("⚠ " + e.getMessage() + " Пробую ще раз, повільніше…", false);
              }
            }
          } finally { runOnUiThread(() -> getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)); js("espProg(-1,'')"); }
          msg("✅ Готово. Плата перезапускається. Якщо не стартувала — натисніть на ній RST.", true);
          return;
        }
        if (op.equals("mesh")) {
          // Meshtastic: сирий міст байтів, протокол (кадри 94 C3 len + protobuf) розбирає JS
          mesh().stop();
          meshOn = true; MeshService.begin(this); meshQ.clear(); byte[] rb = new byte[4096];
          byte[] wake = new byte[32]; java.util.Arrays.fill(wake, (byte) 0xC3); port.write(wake, 1000);
          try { Thread.sleep(100); } catch (InterruptedException ignored) {}
          msg("Meshtastic: порт відкрито (115200)", false);
          final String js0 = "meshState(1,\"USB\")"; runOnUiThread(() -> web.evaluateJavascript(js0, null));
          while (meshOn) {
            byte[] w; while ((w = meshQ.poll()) != null) port.write(w, 2000);
            int r0 = port.read(rb, 60);
            if (r0 > 0) {
              final String js = "meshRx(\"" + android.util.Base64.encodeToString(rb, 0, r0, android.util.Base64.NO_WRAP) + "\")";
              runOnUiThread(() -> web.evaluateJavascript(js, null));
            }
          }
          msg("Meshtastic відключено.", true);
          final String js1 = "meshState(0,\"\")"; runOnUiThread(() -> web.evaluateJavascript(js1, null));
          return;
        }
        if (op.equals("screen")) {
          // Трансляція екрана прошивки F4HWN (ENABLE_FEAT_F4HWN_SCREENSHOT), протокол як у k5viewer:
          // телефон шле 55 AA 00 00, рація — AA 55 02 <len BE> [блок, 8 байт]… 0A (або тип 01 — весь кадр 1024 байти).
          scrOn = true; byte[] fb = new byte[1024], rb = new byte[4096], acc = new byte[16384]; int n = 0; long ka = 0, lastSend = 0, lastData = System.currentTimeMillis(); boolean dirty = false, told = false;
          msg("Чекаю екран рації…", false);
          while (scrOn) {
            long now = System.currentTimeMillis();
            if (now - ka > 400) { port.write(new byte[]{0x55, (byte) 0xAA, 0, 0}, 500); ka = now; }
            int r0 = port.read(rb, 100);
            if (r0 > 0) { if (n + r0 > acc.length) n = 0; System.arraycopy(rb, 0, acc, n, r0); n += r0; }
            int i = 0;
            while (true) {
              while (i + 1 < n && !((acc[i] & 0xff) == 0xAA && (acc[i + 1] & 0xff) == 0x55)) i++;
              if (i + 5 > n) break;
              int type = acc[i + 2] & 0xff, len = (acc[i + 3] & 0xff) << 8 | (acc[i + 4] & 0xff);
              if (!((type == 1 && len == 1024) || (type == 2 && len % 9 == 0 && len <= 1152))) { i += 2; continue; }
              if (i + 5 + len > n) break;
              if (type == 1) System.arraycopy(acc, i + 5, fb, 0, 1024);
              else for (int k = 0; k + 9 <= len; k += 9) { int bl = acc[i + 5 + k] & 0xff; if (bl < 128) System.arraycopy(acc, i + 6 + k, fb, bl * 8, 8); }
              i += 5 + len; dirty = true; lastData = now;
            }
            if (i > 0) { System.arraycopy(acc, i, acc, 0, n - i); n -= i; }
            if (dirty && now - lastSend > 120) {
              final String js = "radioScreen(\"" + android.util.Base64.encodeToString(fb, android.util.Base64.NO_WRAP) + "\")";
              runOnUiThread(() -> web.evaluateJavascript(js, null)); lastSend = now; dirty = false;
            }
            if (!told && now - lastData > 5000) {
              told = true;
              // Автовизначення: екрана немає — питаємо прошивку і переходимо на рівень сигналу
              String fwn = "?";
              try { fwn = new UvK1(port).hello(); } catch (Exception e) { msg("Рація не відповідає: " + e.getMessage(), false); }
              final String jf = "scrFallback(" + JSONObject.quote(fwn) + ")";
              runOnUiThread(() -> web.evaluateJavascript(jf, null));
              msg("Прошивка «" + fwn + "» не надсилає екран (це вміють лише F4HWN зі SCREENSHOT). Показую рівень сигналу — коли рація зупиняється на сигналі, це видно тут.", false);
              UvK1 ur = new UvK1(port); int fails = 0;
              while (scrOn && fails < 10) {
                try { int[] v = ur.rssi(); fails = 0; final String js = "rssiData(" + v[0] + "," + v[1] + "," + v[2] + ")"; runOnUiThread(() -> web.evaluateJavascript(js, null)); }
                catch (Exception e) { fails++; }
                try { Thread.sleep(150); } catch (InterruptedException ignored) {}
              }
              if (fails >= 10) msg("Ця прошивка не віддає і рівень сигналу.", false);
              break;
            }
          }
          msg("Трансляцію зупинено.", true);
          return;
        }
        if (op.equals("assets") || op.equals("slot") || op.equals("slots")) {
          UvK1 ur = new UvK1(port); String v = null;
          for (int t = 0; t < 3 && v == null; t++) try { v = ur.hello(); } catch (Exception e) { if (t == 2) throw e; }
          msg("Рація: " + v, false);
          if (op.equals("slots")) {
            JSONArray a = new JSONArray();
            for (int sl = 1; sl <= 4; sl++) {
              byte[] r = ur.cmd(0x0720, new byte[]{(byte) sl}, 2000);
              JSONObject o = new JSONObject().put("slot", sl).put("status", r.length > 5 ? r[5] & 0xff : 99);
              if (r.length >= 6 + 64 && (r[5] & 0xff) == 0) { o.put("name", Fwpkg.cstr(r, 6 + 16, 16)).put("ver", Fwpkg.cstr(r, 6 + 32, 16)).put("size", Fwpkg.u32(r, 6 + 8)); }
              a.put(o);
            }
            final String js = "slotList(" + JSONObject.quote(a.toString()) + ")";
            runOnUiThread(() -> web.evaluateJavascript(js, null));
            msg("Слоти прочитано.", true); return;
          }
          JSONObject jo = new JSONObject(json);
          byte[] fw = android.util.Base64.decode(jo.getString("b64"), 0);
          byte[][] pk = Fwpkg.split(fw);
          if (op.equals("assets")) {
            if (pk == null) throw new Exception("У цьому файлі немає шрифтів і меню (це не пакет F4HWN v7).");
            Fwpkg.writeAssets(ur, 0xFF, pk[1], m -> msg(m, false));
            msg("Готово: шрифти й меню записано.", true); return;
          }
          Fwpkg.writeSlot(ur, jo.getInt("slot"), pk != null ? pk[0] : fw, pk != null ? pk[1] : null, jo.optString("name"), jo.optString("ver"), m -> msg(m, false));
          msg("Готово: прошивку записано в слот " + jo.getInt("slot") + ". Вибрати її можна в меню рації (мультизавантаження).", true); return;
        }
        if (op.equals("flash")) {
          byte[] fw = android.util.Base64.decode(json, 0);
          Flasher fl = new Flasher(port);
          msg("Чекаю рацію в режимі прошивки (до 30 с)…", false);
          String bl = fl.waitBootloader(30);
          msg("Завантажувач: " + bl, false);
          int rv = fw.length >= 8 ? (fw[4] & 0xff) | (fw[5] & 0xff) << 8 | (fw[6] & 0xff) << 16 | (fw[7] & 0xff) << 24 : 0;
          // Пакет F4HWN v7 (програма + шрифти/меню + трейлер FWAT): через завантажувач іде лише програма
          byte[][] pk = Fwpkg.split(fw); byte[] pack = null;
          if (pk != null) { fw = pk[0]; pack = pk[1]; msg("Пакет F4HWN: програма " + fw.length + " байт + шрифти й меню " + pack.length + " байт", false); }
          boolean inApp = rv >= 0x08002000 && rv < 0x08020000;
          String want = fwModel; fwModel = "";
          if (want.equals("k10") && !fl.k10 || want.equals("k1") && !bl.startsWith("7.") || want.equals("k1") && fl.k10 || want.equals("k5") && (fl.k10 || !bl.matches("^[1-5]\\..*"))) throw new Exception("Прошивку вибрано для іншої моделі рації. Нічого не записано.");
          if (fl.k10) {
            if (!inApp) throw new Exception("Цей файл не для UV-K10 (вектор скидання 0x" + Integer.toHexString(rv) + ", а має бути 0x08002000…0x0801FFFF). Для K10 потрібен «сирий» .bin саме для K10 (напр. f4hwn.k10.bin). Нічого не записано.");
            if (fw.length > Flasher.MAX) throw new Exception("Файл завеликий для UV-K10 (" + fw.length + " байт, максимум 122880)");
            msg("Рація UV-K10 / K10 Pro — пишу…", false);
            for (int att = 1; ; att++) {
              try { fl.flash(fw, bl, m -> msg(m, false)); break; }
              catch (IOException e) {
                if (att >= 6) throw e;
                msg("⚠ " + e.getMessage() + ". Починаю заново (спроба " + (att + 1) + " з 6), чекаю рацію в режимі прошивки до 60 с…", false);
                bl = fl.waitBootloader(60);
              }
            }
          } else if (bl.startsWith("7.")) {
            if (!inApp) throw new Exception("Цей файл не для UV-K1 / K5 V3 (вектор скидання 0x" + Integer.toHexString(rv) + "). Нічого не записано.");
            if (fw.length > Flasher.MAX) throw new Exception("Файл завеликий для UV-K1 / K5 V3 (" + fw.length + " байт)");
            msg("Рація UV-K1 / UV-K5 V3 — пишу…", false);
            for (int att = 1; ; att++) {
              try { fl.flash(fw, bl, m -> msg(m, false)); break; }
              catch (IOException e) {
                if (att >= 6) throw new Exception("Рація перезапускалась " + att + " разів підряд. Зарядіть її (або поставте на зарядку), вимкніть ліхтарик і спробуйте ще раз. " + e.getMessage());
                msg("⚠ " + (e instanceof Flasher.Restart ? "Рація перезапустилась" : e.getMessage()) + ". Починаю запис заново (спроба " + (att + 1) + " з 6). Якщо рація вийшла з режиму прошивки — вимкніть її і ввімкніть з натиснутим PTT (чекаю до 60 с)…", false);
                bl = fl.waitBootloader(60);
                msg("Завантажувач: " + bl + " — пишу заново…", false);
              }
            }
          } else if (bl.matches("^[1-5]\\..*")) {
            if (inApp || fw.length > 0xF000) throw new Exception("Ця прошивка для K1 / K5 V3 / K10 — для старого UV-K5 / K5(8) вона не підходить. Нічого не записано.");
            msg("Рація UV-K5 / K5(8) / K6 — пишу…", false);
            fl.flashClassic(fw, m -> msg(m, false));
          } else throw new Exception("Завантажувач «" + bl + "» невідомий (змінений завантажувач?). Прошивку зупинено, щоб не зіпсувати рацію. Надішліть розробнику цей рядок.");
          if (pack != null) {
            msg("Програму записано. Крок 2: шрифти й меню. Чекаю, поки рація запуститься (до 40 с; якщо не перезапустилась — вимкніть і ввімкніть звичайно)…", false);
            UvK1 ur = new UvK1(port); String v = null; long end = System.currentTimeMillis() + 40000;
            try { Thread.sleep(3000); } catch (InterruptedException ignored) {}
            while (v == null && System.currentTimeMillis() < end) { try { v = ur.hello(); } catch (Exception e) { try { Thread.sleep(1000); } catch (InterruptedException ignored) {} } }
            if (v == null) throw new Exception("Рація не відповіла після прошивки. Програму записано, але шрифти й меню ні: виберіть той самий файл ще раз і натисніть «📝 Дописати шрифти й меню», коли рація працює звичайно.");
            msg("Рація: " + v, false);
            Fwpkg.writeAssets(ur, 0xFF, pack, m -> msg(m, false));
          }
          msg("Готово: прошивку записано. Рація перезавантажиться сама (якщо ні — вимкніть і ввімкніть).", true);
          return;
        }
        try { Thread.sleep(300); } catch (InterruptedException ignored) {}
        UvK1 r = new UvK1(port);
        msg("З'єднання з рацією…", false);
        String fw = null; IOException firstErr = null;
        for (int baud : new int[]{38400, 115200, 57600, 19200, 9600}) {
          try { port.setParameters(baud, 8, UsbSerialPort.STOPBITS_1, UsbSerialPort.PARITY_NONE); fw = r.hello(); if (baud != 38400) msg("Швидкість " + baud, false); break; }
          catch (IOException e) { if (firstErr == null) firstErr = e; if (e.getMessage() != null && e.getMessage().contains("прошивки")) throw e; msg("Немає відповіді на " + baud + ", пробую іншу швидкість…", false); }
        }
        if (fw == null) throw firstErr;
        msg("Прошивка: " + fw, false);
        boolean known = fw.matches("^v?(7\\.0[0-9]|[2-5]\\.0[0-9])\\..*") || fw.toLowerCase().matches(".*(autumn|f4hwn|gogu|egzumer|fusion|karina|карин).*");
        boolean unkWrite = !known && !op.equals("read") && !op.equals("setread") && !op.equals("rssi") && !op.equals("cal") && !op.equals("check") && !op.equals("applist");
        if (unkWrite) {
          if (!askUnknown(fw)) { msg("Запис скасовано. У рації нічого не змінено.", true); return; }
          r.hello(); // поки чекали відповіді, рація могла завершити сеанс
        }
        r.detect(fw);
        if (r.layout == 1) msg("Розкладка пам'яті: F4HWN, 1024 канали (застосунок працює з каналами 1…200, решту не чіпає)", false);
        js("rset1024(" + r.layout + ")");
        if (op.startsWith("app")) { appOp(r, op, fw, json); return; }
        if (op.equals("cal") || op.equals("calrestore") || op.equals("check")) { calOp(r, op, fw, json); return; }
        if (unkWrite && op.equals("setwrite")) msg("Резервна копія: " + fullBackup(r), false);
        if (op.equals("restore")) {
          File[] bs = getExternalFilesDir(null).listFiles((d, n) -> n.startsWith("uvk1_backup_"));
          if (bs == null || bs.length == 0) throw new Exception("Резервних копій немає");
          java.util.Arrays.sort(bs);
          File src = bs[bs.length - 1];
          if (json != null && !json.isEmpty()) {
            src = null;
            for (File f : bs) if (f.getName().equals(json)) src = f;
            if (src == null) throw new Exception("Копію не знайдено: " + json);
          }
          bs = new File[]{src};
          byte[] img = Files.readAllBytes(src.toPath());
          if (img.length != UvK1.PROG_SIZE) throw new Exception("Пошкоджена резервна копія");
          byte[] fx = UvK1.fixOld(img); boolean part = fx != img;
          if (part) { img = fx; msg("Копію зроблено старою версією застосунку з F4HWN: частоти відновлю, а назв каналів і налаштувань у ній немає", false); }
          if (unkWrite) msg("Резервна копія: " + fullBackup(r), false);
          for (int a = 0; a < UvK1.PROG_SIZE; a += UvK1.BLOCK) {
            byte[] b = new byte[UvK1.BLOCK]; System.arraycopy(img, a, b, 0, UvK1.BLOCK);
            if (part && a >= 0x0C80) { byte[] cur = r.readMem(a, UvK1.BLOCK); for (int k = 0; k < UvK1.BLOCK; k++) if (!UvK1.isAttr(a + k)) b[k] = cur[k]; }
            r.writeMem(a, b);
            msg("Відновлення… " + (a * 100 / UvK1.PROG_SIZE) + "%", false);
          }
          r.reset();
          msg("Відновлено з " + bs[bs.length - 1].getName() + ". Рація перезавантажується.", true);
          return;
        }
        if (op.equals("rssi")) {
          rssiOn = true; msg("Вимірюю рівень сигналу…", false);
          int fl = 0, okN = 0;
          while (rssiOn) {
            int[] v;
            try { v = r.rssi(); fl = 0; okN++; }
            catch (Exception e) {
              if (++fl < 4) { try { Thread.sleep(300); } catch (InterruptedException ignored) {} continue; }
              rssiOn = false;
              msg(okN == 0 ? "Ваша прошивка (" + fw + ") не віддає рівень сигналу через кабель. Також рація не відповідає, коли на ній відкритий спектр, меню чи йде сканування — вийдіть у звичайний екран і спробуйте ще раз." : "Рація перестала відповідати (відкрито меню/спектр?). Вимірювання зупинено.", true);
              return;
            }
            final String js = "rssiData(" + v[0] + "," + v[1] + "," + v[2] + ")";
            runOnUiThread(() -> web.evaluateJavascript(js, null));
            try { Thread.sleep(150); } catch (InterruptedException ignored) {}
          }
          msg("Вимірювання зупинено.", true);
          return;
        }
        if (op.equals("setread") || op.equals("setwrite")) {
          // Загальні налаштування: 0x0E70…0x0EFF (розмітка як у драйвері CHIRP uvk5)
          byte[] b = new byte[0x100];
          System.arraycopy(r.readMem(0x0E00, 0x80), 0, b, 0, 0x80);
          System.arraycopy(r.readMem(0x0E80, 0x80), 0, b, 0x80, 0x80);
          if (op.equals("setwrite")) {
            byte[] nw = android.util.Base64.decode(json, 0);
            if (nw.length != 0x90) throw new Exception("Неправильні дані налаштувань");
            byte[] o = b.clone();
            System.arraycopy(nw, 0, b, 0x70, 0x90);
            for (int a = 0; a < 0x100; a += 0x80) {
              boolean ch = false; for (int i = a; i < a + 0x80; i++) if (o[i] != b[i]) ch = true;
              if (ch) { byte[] blk = new byte[0x80]; System.arraycopy(b, a, blk, 0, 0x80); r.writeMem(0x0E00 + a, blk); }
            }
            r.reset();
            msg("Налаштування записано. Рація перезавантажується.", true);
            return;
          }
          byte[] s0 = new byte[0x90]; System.arraycopy(b, 0x70, s0, 0, 0x90);
          final String js = JSONObject.quote(android.util.Base64.encodeToString(s0, android.util.Base64.NO_WRAP));
          runOnUiThread(() -> web.evaluateJavascript("radioSettings(" + js + ")", null));
          msg("Налаштування зчитано.", true);
          return;
        }
        byte[] img = new byte[UvK1.PROG_SIZE];
        for (int a = 0; a < UvK1.PROG_SIZE; a += UvK1.BLOCK) {
          System.arraycopy(r.readMem(a, UvK1.BLOCK), 0, img, a, UvK1.BLOCK);
          msg("Читання пам'яті… " + (a * 100 / UvK1.PROG_SIZE) + "%", false);
        }
        File bf = new File(getExternalFilesDir(null), "uvk1_backup_" + System.currentTimeMillis() + ".bin");
        try (FileOutputStream o = new FileOutputStream(bf)) { o.write(img); }
        if (op.equals("read")) {
          JSONArray out = decodeChannels(img);
          final String js = out.toString();
          runOnUiThread(() -> web.evaluateJavascript("radioChannels(" + js + ")", null));
          msg("Прочитано каналів: " + out.length() + ". Резервну копію збережено: " + bf.getName(), true);
          return;
        }
        if (op.equals("edit")) {
          byte[] orig = img.clone();
          JSONArray arr = new JSONArray(json);
          for (int i = 0; i < arr.length(); i++) {
            JSONObject c = arr.getJSONObject(i);
            int n = c.getInt("n") - 1;
            if (n < 0 || n > 199) continue;
            if (c.optBoolean("empty")) { UvK1.clearChannel(img, n); continue; }
            UvK1.setChannel(img, n, c.optString("name"), c.getDouble("rx"), c.optDouble("off", 0), c.optString("tone", ""),
                c.optBoolean("narrow"), c.optBoolean("am"), c.optInt("power", 2), c.optBoolean("scan1"), c.optBoolean("scan2"));
            UvK1.setExtras(img, n, c);
            if (c.optBoolean("txoff")) UvK1.setTxOff(img, n);
          }
          int changed = writeChanged(r, img, orig);
          r.reset();
          msg("Готово: змінено каналів " + arr.length() + " (блоків " + changed + "). Рація перезавантажується. Резервна копія: " + bf.getName(), true);
          return;
        }
        byte[] orig = img.clone();
        JSONArray arr = new JSONArray(json);
        for (int i = 0; i < arr.length(); i++) {
          JSONObject c = arr.getJSONObject(i);
          int n = start - 1 + i;
          if (n > 199) break;
          UvK1.setChannel(img, n, c.optString("name"), c.getDouble("rx"), c.optDouble("off", 0), c.optString("tone", ""), narrow, power, true);
        }
        writeChanged(r, img, orig);
        r.reset();
        msg("Готово: записано каналів " + Math.min(arr.length(), 201 - start) + " (з №" + start + "). Рація перезавантажується. Резервна копія: " + bf.getName(), true);
      } catch (Exception e) {
        msg("Помилка: " + e.getMessage(), true);
      } finally {
        try { port.close(); } catch (Exception ignored) {}
        busy = false;
        if (op.equals("term")) { termOn = false; js("termState(0)"); }
        if (op.equals("mc")) { mcOn = false; js("mcState(0,\"USB від'єднано.\")"); }
        if (op.equals("ats")) { atsOn = false; js("atsState(0,\"USB від'єднано.\")"); }
        if (op.equals("mesh")) MeshService.end(this);
        if (op.equals("mesh") && meshOn) { meshOn = false; runOnUiThread(() -> web.evaluateJavascript("meshState(0,\"USB: з'єднання втрачено\")", null)); }
      }
    }).start();
  }

  static byte[] httpGet(String url) throws java.io.IOException {
    java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
    c.setConnectTimeout(15000); c.setReadTimeout(30000);
    c.setRequestProperty("User-Agent", "RepeatersUA-Android/1.8 (amateur radio repeater app)");
    if (c.getResponseCode() != 200) throw new java.io.IOException("HTTP " + c.getResponseCode() + " " + url);
    try (java.io.InputStream in = c.getInputStream()) {
      java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream(); byte[] b = new byte[16384]; int n;
      while ((n = in.read(b)) > 0) o.write(b, 0, n); return o.toByteArray();
    }
  }
  static void sizeOf(File f, long[] t) {
    File[] l = f.listFiles(); if (l == null) return;
    for (File x : l) { if (x.isDirectory()) sizeOf(x, t); else { t[0]++; t[1] += x.length(); } }
  }
  static void delTree(File f) {
    File[] l = f.listFiles(); if (l != null) for (File x : l) delTree(x); f.delete();
  }

  /** Тайли OSM, які ви переглядали, зберігаються й показуються без інтернету (масове завантаження заборонене правилами OSM). */
  static WebResourceResponse none() { return new WebResourceResponse("image/png", null, 404, "none", new java.util.HashMap<>(), new java.io.ByteArrayInputStream(new byte[0])); }
  File elevFile(int z, int x, int y) { return new File(getFilesDir(), "elev/" + z + "/" + x + "/" + y + ".png"); }
  /** Рельєф із завантажених висот: колір за висотою й тіні. В інтернет не звертається. */
  WebResourceResponse relief(Uri u) {
    try {
      java.util.List<String> p = u.getPathSegments();
      int z = Integer.parseInt(p.get(0)), x = Integer.parseInt(p.get(1)), y = Integer.parseInt(p.get(2).replace(".png", ""));
      File f = elevFile(z, x, y); if (!f.exists()) return none();
      android.graphics.Bitmap b = android.graphics.BitmapFactory.decodeFile(f.getPath()); if (b == null) return none();
      int n = 256; int[] c = new int[n * n]; b.getPixels(c, 0, n, 0, 0, n, n); double[] h = new double[n * n];
      for (int i = 0; i < c.length; i++) h[i] = ((c[i] >> 16) & 255) * 256 + ((c[i] >> 8) & 255) + (c[i] & 255) / 256.0 - 32768;
      double m = 40075016.0 / (1 << z) / 256 * Math.cos(Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + .5) / (1 << z)))));
      int[][] st = {{0, 40, 66, 54}, {120, 52, 84, 62}, {200, 84, 98, 66}, {300, 116, 104, 72}, {600, 134, 112, 88}, {1200, 158, 146, 134}, {2200, 220, 220, 224}};
      for (int i = 0; i < n; i++) for (int j = 0; j < n; j++) {
        double v = h[i * n + j], dx = (h[i * n + Math.min(n - 1, j + 1)] - h[i * n + Math.max(0, j - 1)]) / 2 / m, dy = (h[Math.min(n - 1, i + 1) * n + j] - h[Math.max(0, i - 1) * n + j]) / 2 / m;
        double k = 1 + Math.max(-.5, Math.min(.5, (dx + dy) * 5)); int a = 0; while (a < st.length - 2 && v > st[a + 1][0]) a++;
        double t = Math.max(0, Math.min(1, (v - st[a][0]) / (st[a + 1][0] - st[a][0]))); int o = 255;
        for (int q = 1; q < 4; q++) o = o << 8 | (int) Math.max(0, Math.min(255, (st[a][q] + (st[a + 1][q] - st[a][q]) * t) * k));
        c[i * n + j] = o;
      }
      java.io.ByteArrayOutputStream os = new java.io.ByteArrayOutputStream();
      android.graphics.Bitmap.createBitmap(c, n, n, android.graphics.Bitmap.Config.ARGB_8888).compress(android.graphics.Bitmap.CompressFormat.PNG, 90, os);
      return new WebResourceResponse("image/png", null, new java.io.ByteArrayInputStream(os.toByteArray()));
    } catch (Exception e) { return none(); }
  }
  static int[] txy(double la, double lo, int z) { int n = 1 << z; double r = Math.toRadians(la); return new int[]{Math.max(0, Math.min(n - 1, (int) ((lo + 180) / 360 * n))), Math.max(0, Math.min(n - 1, (int) ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)))}; }
  volatile boolean areaOn;
  WebResourceResponse tile(Uri u) {
    try {
      java.util.List<String> p = u.getPathSegments();
      if (p.size() != 3 || !p.get(2).endsWith(".png")) return null;
      File f = new File(getFilesDir(), "tiles/" + p.get(0) + "/" + p.get(1) + "/" + p.get(2));
      boolean fresh = f.exists() && System.currentTimeMillis() - f.lastModified() < 30L * 86400000L;
      if ("c".equals(u.getQuery())) return f.exists() ? new WebResourceResponse("image/png", null, new java.io.FileInputStream(f)) : none(); // лише з пам'яті телефона
      if (!fresh) {
        try {
          byte[] d = httpGet(u.toString());
          f.getParentFile().mkdirs();
          try (FileOutputStream o = new FileOutputStream(f)) { o.write(d); }
        } catch (Exception e) { if (!f.exists()) return null; }
      }
      return new WebResourceResponse("image/png", null, new java.io.FileInputStream(f));
    } catch (Exception e) { return null; }
  }

  private ValueCallback<Uri[]> fileCb;
  private android.webkit.PermissionRequest pendingAudio;
  @Override protected void onActivityResult(int req, int res, Intent data) {
    if (req == 8) {
      String t = "";
      if (res == RESULT_OK && data != null) { java.util.ArrayList<String> l = data.getStringArrayListExtra(android.speech.RecognizerIntent.EXTRA_RESULTS); if (l != null && !l.isEmpty()) t = l.get(0); }
      web.evaluateJavascript("speechDone(" + JSONObject.quote(t) + ")", null);
      return;
    }
    if (req == 7 && fileCb != null) {
      fileCb.onReceiveValue(res == RESULT_OK && data != null && data.getData() != null ? new Uri[]{data.getData()} : null);
      fileCb = null;
    } else super.onActivityResult(req, res, data);
  }

  /** Розбір каналів 1..200 з образу пам'яті UV-K1. */
  static JSONArray decodeChannels(byte[] img) throws org.json.JSONException {
    JSONArray out = new JSONArray();
    for (int n = 0; n < 200; n++) {
      int a = n * 16;
      if ((img[a] & 0xff) == 0xff) continue;
      long f = u32(img, a), o = u32(img, a + 4);
      int shift = img[a + 11] & 3;
      boolean txoff = shift == 2 && o == f;
      double off = txoff ? 0 : shift == 2 ? -o / 100000.0 : shift == 1 ? o / 100000.0 : 0;
      int tf = (img[a + 10] >> 4) & 0x0f, tc = img[a + 9] & 0xff;
      String tone = "";
      if (tf == 1 && tc < UvK1.TONES.length) tone = String.valueOf(UvK1.TONES[tc]);
      else if ((tf == 2 || tf == 3) && tc < UvK1.DCS.length) tone = String.format(java.util.Locale.US, "D%03d%s", UvK1.DCS[tc], tf == 3 ? "I" : "N");
      int attr = img[UvK1.ATTR_BASE + n] & 0xff;
      out.put(new JSONObject().put("n", n + 1).put("rx", f / 100000.0).put("off", off).put("tone", tone).put("txoff", txoff)
          .put("name", UvK1.decName(img, UvK1.NAME_BASE + n * 16)).put("am", (img[a + 11] & 0x10) != 0).put("narrow", (img[a + 12] & 0x02) != 0)
          .put("power", (img[a + 12] >> 2) & 3).put("scan1", (attr & 0x80) != 0).put("scan2", (attr & 0x40) != 0)
          .put("rxtone", UvK1.toneName(img[a + 10] & 0x0f, img[a + 8] & 0xff)).put("bclo", (img[a + 12] & 0x10) != 0).put("rev", (img[a + 12] & 0x01) != 0)
          .put("pttid", (img[a + 13] >> 1) & 3).put("dtmfdec", (img[a + 13] & 1) != 0).put("scr", img[a + 15] & 0xff).put("step", img[a + 14] & 0xff));
    }
    return out;
  }

  static long u32(byte[] b, int a) {
    return (b[a] & 0xffL) | (b[a+1] & 0xffL) << 8 | (b[a+2] & 0xffL) << 16 | (b[a+3] & 0xffL) << 24;
  }

  int writeChanged(UvK1 r, byte[] img, byte[] orig) throws java.io.IOException {
    int changed = 0;
    for (int a = 0; a < UvK1.PROG_SIZE; a += UvK1.BLOCK) {
      boolean diff = false;
      for (int k = a; k < a + UvK1.BLOCK; k++) if (img[k] != orig[k]) { diff = true; break; }
      if (!diff) continue;
      byte[] b = new byte[UvK1.BLOCK]; System.arraycopy(img, a, b, 0, UvK1.BLOCK);
      r.writeMem(a, b); changed++;
      msg("Запис… блок " + changed, false);
    }
    return changed;
  }

  class Bridge {
    @JavascriptInterface public void share(String name, String text) {
      runOnUiThread(() -> {
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType("text/plain"); i.putExtra(Intent.EXTRA_SUBJECT, name); i.putExtra(Intent.EXTRA_TEXT, text);
        startActivity(Intent.createChooser(i, name));
      });
    }
    @JavascriptInterface public String usbInfo() {
      StringBuilder b = new StringBuilder();
      b.append("USB host (OTG): ").append(getPackageManager().hasSystemFeature("android.hardware.usb.host") ? "є" : "НЕМАЄ").append('\n');
      UsbManager um = (UsbManager) getSystemService(Context.USB_SERVICE);
      java.util.Collection<android.hardware.usb.UsbDevice> all = um.getDeviceList().values();
      b.append("Пристроїв USB: ").append(all.size()).append('\n');
      List<UsbSerialDriver> ds = UsbSerialProber.getDefaultProber().findAllDrivers(um);
      for (android.hardware.usb.UsbDevice d : all) {
        b.append(String.format("• %04X:%04X", d.getVendorId(), d.getProductId()));
        try { if (d.getProductName() != null) b.append(" ").append(d.getProductName()); if (d.getManufacturerName() != null) b.append(" (").append(d.getManufacturerName()).append(")"); } catch (Exception ignored) {}
        b.append("\n  інтерфейси:");
        for (int i = 0; i < d.getInterfaceCount(); i++) b.append(" ").append(d.getInterface(i).getInterfaceClass());
        String drv = "немає";
        for (UsbSerialDriver x : ds) if (x.getDevice().equals(d)) drv = x.getClass().getSimpleName().replace("SerialDriver", "");
        b.append("\n  драйвер: ").append(drv).append(", дозвіл: ").append(um.hasPermission(d) ? "так" : "ні").append('\n');
      }
      return b.toString();
    }
    @JavascriptInterface public void radioRead() { radio("read", null, 0, false, 2); }
    @JavascriptInterface public void radioWrite(String json, int start, boolean narrow, int power) { radio("write", json, start, narrow, power); }
    /** HearHam не віддає CORS-заголовків, тому завантажуємо нативно й відбираємо лише Україну. */
    /** Завантажити текст за https-адресою (без обмежень CORS). Результат: fetchDone(id, text) або fetchFail(id, error). */
    @JavascriptInterface public void fetchUrl(String id, String url) {
      boolean eibi = url.matches("https?://(www\\.)?eibispace\\.de/.*"); // розклад віддають і без https; це відкриті дані
      if (!url.startsWith("https://") && !eibi) return;
      new Thread(() -> {
        try {
          java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
          c.setConnectTimeout(20000); c.setReadTimeout(60000);
          c.setRequestProperty("User-Agent", "RepeatersUA-Android");
          if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
          StringBuilder sb = new StringBuilder();
          try (java.io.Reader rd = new java.io.InputStreamReader(c.getInputStream(), eibi ? "ISO-8859-1" : "UTF-8")) {
            char[] buf = new char[16384]; int n; while ((n = rd.read(buf)) > 0 && sb.length() < (4 << 20)) sb.append(buf, 0, n);
          }
          String js = "fetchDone(" + JSONObject.quote(id) + "," + JSONObject.quote(sb.toString()) + ")";
          runOnUiThread(() -> web.evaluateJavascript(js, null));
        } catch (Exception e) {
          String js = "fetchFail(" + JSONObject.quote(id) + "," + JSONObject.quote(String.valueOf(e.getMessage())) + ")";
          runOnUiThread(() -> web.evaluateJavascript(js, null));
        }
      }).start();
    }
    @JavascriptInterface public void fetchHearham() {
      new Thread(() -> {
        try {
          java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL("https://hearham.com/api/repeaters/v1").openConnection();
          c.setConnectTimeout(20000); c.setReadTimeout(60000);
          c.setRequestProperty("User-Agent", "RepeatersUA-Android");
          if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
          StringBuilder sb = new StringBuilder(12 << 20);
          try (java.io.Reader rd = new java.io.InputStreamReader(c.getInputStream(), "UTF-8")) {
            char[] buf = new char[65536]; int n; while ((n = rd.read(buf)) > 0) sb.append(buf, 0, n);
          }
          JSONArray all = new JSONArray(sb.toString()); sb.setLength(0);
          JSONArray ua = new JSONArray();
          for (int i = 0; i < all.length(); i++) {
            JSONObject r = all.getJSONObject(i);
            String city = r.optString("city", "").toLowerCase(), cs = r.optString("callsign", "").toUpperCase();
            double la = r.optDouble("latitude", 0), lo = r.optDouble("longitude", 0);
            boolean pfx = cs.matches("^(U[R-Z]|E[M-O])\\d.*");
            if (city.contains("ukrain") || (pfx && la >= 44 && la <= 52.4 && lo >= 22.1 && lo <= 40.2)) ua.put(r);
          }
          final String js = ua.toString();
          runOnUiThread(() -> web.evaluateJavascript("hearhamDone(" + js + ")", null));
        } catch (Throwable e) {
          final String msg = JSONObject.quote(String.valueOf(e.getMessage()));
          runOnUiThread(() -> web.evaluateJavascript("hearhamFail(" + msg + ")", null));
        }
      }).start();
    }
    @JavascriptInterface public String appVersion() {
      try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return "0"; }
    }
    /** Завантажує APK нового випуску й відкриває системне встановлення. */
    @JavascriptInterface public void installUpdate(String url) {
      try {
        android.app.DownloadManager dm = (android.app.DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
        android.app.DownloadManager.Request rq = new android.app.DownloadManager.Request(Uri.parse(url))
            .setTitle("Ефір — оновлення").setMimeType("application/vnd.android.package-archive")
            .setDestinationInExternalFilesDir(MainActivity.this, null, "update-" + System.currentTimeMillis() + ".apk")
            .setNotificationVisibility(android.app.DownloadManager.Request.VISIBILITY_VISIBLE);
        final long id = dm.enqueue(rq);
        updMsg("Завантаження оновлення…");
        BroadcastReceiver done = new BroadcastReceiver() {
          @Override public void onReceive(Context c, Intent i) {
            if (i.getLongExtra(android.app.DownloadManager.EXTRA_DOWNLOAD_ID, -1) != id) return;
            unregisterReceiver(this);
            Uri u = dm.getUriForDownloadedFile(id);
            if (u == null) { updMsg("Не вдалося завантажити оновлення"); return; }
            if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
              updMsg("Дозвольте застосунку встановлювати оновлення й натисніть «Оновити» ще раз");
              startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
              return;
            }
            Intent in = new Intent(Intent.ACTION_VIEW).setDataAndType(u, "application/vnd.android.package-archive")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(in);
          }
        };
        IntentFilter f = new IntentFilter(android.app.DownloadManager.ACTION_DOWNLOAD_COMPLETE);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(done, f, Context.RECEIVER_EXPORTED); else registerReceiver(done, f);
      } catch (Exception e) { updMsg("Помилка оновлення: " + e.getMessage()); }
    }
    @JavascriptInterface public void radioEdit(String json) { radio("edit", json, 0, false, 2); }
    @JavascriptInterface public void calRead() { radio("cal", null, 0, false, 2); }
    @JavascriptInterface public void calRestore(String name) { radio("calrestore", name, 0, false, 2); }
    @JavascriptInterface public void appScan() { radio("applist", null, 0, false, 2); }
    @JavascriptInterface public void appRemove(int slot, String name) { try { radio("appdel", new JSONObject().put("slot", slot).put("name", name).toString(), 0, false, 2); } catch (Exception e) { msg("Помилка: " + e.getMessage(), true); } }
    /** Файл із каталогу (path + sha256) або свій (b64). */
    @JavascriptInterface public void appInstall(String path, String sha, String b64) {
      if (busy) { msg("Зачекайте: попередня операція ще триває", false); return; }
      new Thread(() -> { try {
        byte[] b;
        if (b64 != null && !b64.isEmpty()) b = android.util.Base64.decode(b64, 0);
        else {
          if (!path.matches("apps/[A-Za-z0-9._ /()+-]+\\.app") || path.contains("..")) throw new Exception("Хибний шлях у каталозі");
          msg("Завантажую застосунок…", false);
          try { b = httpGet("https://raw.githubusercontent.com/armel/fusion-community/HEAD/" + path.replace(" ", "%20")); } catch (java.io.IOException e) { throw new Exception("Файл не завантажився. Перевірте інтернет."); }
          if (!sha256(b).equalsIgnoreCase(sha)) throw new Exception("Файл не збігається з каталогом. Нічого не записано.");
        }
        String e = AppPool.bad(b); if (e != null) throw new Exception("Не можна записати: " + e);
        appFile = b; runOnUiThread(() -> radio("appput", null, 0, false, 2));
      } catch (Exception e) { msg("Помилка: " + e.getMessage(), true); } }).start();
    }
    /** Чи показує прошивка рації українські літери в назвах: 0 — ні, 1 — K1 і K5 V3, 2 — K5. */
    @JavascriptInterface public void radioNames(int mode) { UvK1.nameMode = mode; }
    @JavascriptInterface public void radioCheck() { radio("check", null, 0, false, 2); }
    @JavascriptInterface public String calList() {
      JSONArray a = new JSONArray();
      try { for (File f : calFiles()) a.put(new JSONObject().put("n", f.getName()).put("t", f.lastModified()).put("b64", android.util.Base64.encodeToString(Files.readAllBytes(f.toPath()), android.util.Base64.NO_WRAP))); } catch (Exception ignored) {}
      return a.toString();
    }
    /** Додає копію з файла (наприклад, збережену в хмарі). */
    @JavascriptInterface public String calImport(String b64) {
      try {
        byte[] c = android.util.Base64.decode(b64, 0); if (c.length != 0x200 && c.length != UvK1.CAL_LEN) return "Файл має бути 512 байт, а тут " + c.length;
        String bad = UvK1.badCal(c); if (bad != null) return "Файл не схожий на калібрування: " + bad;
        try (FileOutputStream o = new FileOutputStream(new File(getExternalFilesDir(null), "calib_import_" + System.currentTimeMillis() + ".bin"))) { o.write(c); } return "";
      } catch (Exception e) { return "Не вдалося: " + e.getMessage(); }
    }
    @JavascriptInterface public void radioRestore() { radio("restore", null, 0, false, 2); }
    /** Друк або збереження в PDF через системний діалог. */
    /** Квадрат карти з пам'яті (або з мережі, якщо його ще немає) для плану на друк. */
    @JavascriptInterface public String tileB64(int z, int x, int y) {
      WebResourceResponse r = tile(Uri.parse("https://tile.openstreetmap.org/" + z + "/" + x + "/" + y + ".png")); if (r == null || r.getData() == null) return "";
      try (java.io.InputStream in = r.getData()) { java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream(); byte[] b = new byte[8192]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); return android.util.Base64.encodeToString(o.toByteArray(), android.util.Base64.NO_WRAP); } catch (Exception e) { return ""; }
    }
    @JavascriptInterface public void printHtml(String title, String html) {
      runOnUiThread(() -> {
        WebView pw = new WebView(MainActivity.this);
        pw.setWebViewClient(new WebViewClient() {
          @Override public void onPageFinished(WebView v, String u) {
            android.print.PrintManager pm = (android.print.PrintManager) getSystemService(Context.PRINT_SERVICE);
            pm.print(title, v.createPrintDocumentAdapter(title), new android.print.PrintAttributes.Builder().build());
          }
        });
        pw.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
        printView = pw;
      });
    }
    /** Азимут телефона (градуси від півночі) з датчика орієнтації; -1, якщо датчика немає. */
    @JavascriptInterface public double heading() { startCompass(); return headingDeg; }
    @JavascriptInterface public void stopCompass() { if (sensorListener != null) { ((android.hardware.SensorManager) getSystemService(SENSOR_SERVICE)).unregisterListener(sensorListener); sensorListener = null; } }
    /** Таймер «на зв'язку»: дані для SMS зберігаються, будильник надсилає SMS, якщо ви не відмітилися вчасно. */
    @JavascriptInterface public String setCheckin(String json) {
      try {
        JSONObject j = new JSONObject(json);
        getSharedPreferences("checkin", 0).edit().putString("cfg", json).apply();
        if (j.optBoolean("on") && checkSelfPermission(Manifest.permission.SEND_SMS) != PackageManager.PERMISSION_GRANTED) {
          requestPermissions(new String[]{Manifest.permission.SEND_SMS}, 3);
          return "need-permission";
        }
        CheckIn.schedule(MainActivity.this);
        return "ok";
      } catch (Exception e) { return "error: " + e.getMessage(); }
    }
    @JavascriptInterface public int official() { return Sig.check(MainActivity.this); }
    @JavascriptInterface public void openUrl(String u) { if (u.startsWith("https://")) runOnUiThread(() -> { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); } catch (Exception ignored) {} }); }
    @JavascriptInterface public boolean smsAllowed() { return checkSelfPermission(Manifest.permission.SEND_SMS) == PackageManager.PERMISSION_GRANTED; }
    @JavascriptInterface public void openAppSettings() {
      runOnUiThread(() -> startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))));
    }
    @JavascriptInterface public String locPermission() {
      return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ? "granted" : "denied";
    }
    @JavascriptInterface public void speak(String t) { if (tts != null) tts.speak(t, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "r"); }
    @JavascriptInterface public void vibrate(int ms) {
      android.os.Vibrator v = (android.os.Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
      if (v != null) { if (Build.VERSION.SDK_INT >= 26) v.vibrate(android.os.VibrationEffect.createOneShot(ms, 255)); else v.vibrate(ms); }
    }
    @JavascriptInterface public String backupChannels(String name) {
      try {
        if (!name.startsWith("uvk1_backup_") || name.contains("/")) return "[]";
        byte[] im = Files.readAllBytes(new File(getExternalFilesDir(null), name).toPath());
        return decodeChannels(im.length == UvK1.PROG_SIZE ? UvK1.fixOld(im) : im).toString();
      } catch (Exception e) { return "[]"; }
    }
    @JavascriptInterface public void setWidgetPass(String text) {
      getSharedPreferences("widget", 0).edit().putString("c", text).apply();
      RepeaterWidget.updateAll(MainActivity.this);
    }
    /** Нагадування про прольоти: JSON [{at, text}]. */
    @JavascriptInterface public void setPassAlarms(String json) {
      getSharedPreferences("pass", 0).edit().putString("list", json).apply();
      if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED)
        requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 2);
      PassAlarm.scheduleAll(MainActivity.this);
    }
    @JavascriptInterface public void setAir(String json) {
      getSharedPreferences("air", 0).edit().putString("list", json).apply();
      if (Build.VERSION.SDK_INT >= 33 && !"[]".equals(json) && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) runOnUiThread(() -> requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 2));
      AirAlarm.scheduleAll(MainActivity.this);
    }
    @JavascriptInterface public String airPending() { String p = AirAlarm.pending; AirAlarm.pending = ""; return p; }
    /** Дозвіл на точні будильники (Android 12+). */
    @JavascriptInterface public void airExact() {
      if (Build.VERSION.SDK_INT >= 31) try { startActivity(new Intent("android.settings.REQUEST_SCHEDULE_EXACT_ALARM", Uri.parse("package:" + getPackageName()))); } catch (Exception ignored) {}
    }
    // ---------- записи ефіру ----------
    File recFile(String n) throws Exception { if (!n.matches("[A-Za-z0-9._-]+\\.webm")) throw new Exception("назва"); File d = new File(getExternalFilesDir(null), "rec"); d.mkdirs(); return new File(d, n); }
    @JavascriptInterface public String recPut(String n, String b64) {
      try (FileOutputStream o = new FileOutputStream(recFile(n), true)) { o.write(android.util.Base64.decode(b64, 0)); return ""; } catch (Exception e) { return "" + e.getMessage(); }
    }
    @JavascriptInterface public String recList() {
      JSONArray a = new JSONArray(); File[] l = new File(getExternalFilesDir(null), "rec").listFiles();
      try { if (l != null) for (File f : l) a.put(new JSONObject().put("n", f.getName()).put("s", f.length()).put("t", f.lastModified())); } catch (Exception ignored) {}
      return a.toString();
    }
    @JavascriptInterface public String recRead(String n, int off, int len) {
      try (java.io.RandomAccessFile f = new java.io.RandomAccessFile(recFile(n), "r")) { f.seek(off); byte[] b = new byte[(int) Math.max(0, Math.min(Math.min(len, 1 << 20), f.length() - off))]; f.readFully(b); return android.util.Base64.encodeToString(b, android.util.Base64.NO_WRAP); } catch (Exception e) { return ""; }
    }
    @JavascriptInterface public void recDel(String n) { try { recFile(n).delete(); } catch (Exception ignored) {} }
    @JavascriptInterface public void recShare(String n) { try { shareCopy(recFile(n), "audio/webm"); } catch (Exception e) { updMsg("Не вдалося підготувати файл: " + e.getMessage()); } }
    @JavascriptInterface public void calShare(String n) {
      for (File f : calFiles()) if (f.getName().equals(n)) try { shareCopy(f, "application/octet-stream"); } catch (Exception e) { updMsg("Не вдалося підготувати файл: " + e.getMessage()); }
    }
    @JavascriptInterface public void calDel(String n) { for (File f : calFiles()) if (f.getName().equals(n)) f.delete(); }
    /** Сам файл програми, як його встановлено. Дані застосунку лежать окремо й сюди не входять. */
    @JavascriptInterface public void shareApp() {
      new Thread(() -> { try { File d = new File(getCacheDir(), "share"); d.mkdirs(); String n = "Repeaters-" + appVersion() + ".apk"; Files.copy(new File(getApplicationInfo().sourceDir).toPath(), new File(d, n).toPath(), java.nio.file.StandardCopyOption.REPLACE_EXISTING);
        runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("application/vnd.android.package-archive").putExtra(Intent.EXTRA_STREAM, ShareProvider.uriFor(n)).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), "Передати програму")));
      } catch (Exception e) { js("alert(" + JSONObject.quote("Не вдалося підготувати файл: " + e.getMessage()) + ")"); } }).start();
    }
    void shareCopy(File f, String mime) throws Exception {
      File d = new File(getCacheDir(), "share"); d.mkdirs(); Files.copy(f.toPath(), new File(d, f.getName()).toPath(), java.nio.file.StandardCopyOption.REPLACE_EXISTING);
      runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, ShareProvider.uriFor(f.getName())).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), "Зберегти або надіслати")));
    }
    /** Стан телефона для сторінки перевірки. Без координат, позивного й особистих даних. */
    @JavascriptInterface public String envInfo() {
      JSONObject o = new JSONObject();
      try {
        o.put("app", appVersion()).put("android", Build.VERSION.RELEASE).put("sdk", Build.VERSION.SDK_INT).put("phone", Build.MANUFACTURER + " " + Build.MODEL);
        o.put("otg", getPackageManager().hasSystemFeature("android.hardware.usb.host"));
        o.put("mic", checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED);
        o.put("loc", checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED);
        o.put("note", getSystemService(android.app.NotificationManager.class).areNotificationsEnabled()).put("exact", AirAlarm.exact(MainActivity.this));
        o.put("ble", Build.VERSION.SDK_INT < 31 || checkSelfPermission("android.permission.BLUETOOTH_CONNECT") == PackageManager.PERMISSION_GRANTED);
        o.put("free", getExternalFilesDir(null).getUsableSpace() / 1048576); android.content.pm.PackageInfo w = Build.VERSION.SDK_INT >= 26 ? WebView.getCurrentWebViewPackage() : null; o.put("web", w == null ? "" : w.versionName);
      } catch (Exception e) { try { o.put("err", "" + e.getMessage()); } catch (Exception ignored) {} }
      return o.toString();
    }
    /** Голосовий ввід (системне розпізнавання мовлення). Результат: speechDone(text). */
    @JavascriptInterface public void listen() {
      runOnUiThread(() -> {
        Intent i = new Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL, android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE, "uk-UA").putExtra(android.speech.RecognizerIntent.EXTRA_PROMPT, "Говоріть…");
        try { startActivityForResult(i, 8); } catch (Exception e) { web.evaluateJavascript("speechDone('')", null); }
      });
    }
    /** Поділитися файлом (Google Диск, пошта, месенджер). */
    @JavascriptInterface public void shareFile(String name, String text) {
      try {
        File dir = new File(getCacheDir(), "share"); dir.mkdirs();
        String safe = name.replaceAll("[^A-Za-z0-9._-]", "_");
        boolean wav = safe.endsWith(".wav"), jpg = safe.endsWith(".jpg"), png = (wav || jpg || safe.endsWith(".png")) && text.startsWith("data:");
        Files.write(new File(dir, safe).toPath(), png ? android.util.Base64.decode(text.substring(text.indexOf(',') + 1), 0) : text.getBytes("UTF-8"));
        runOnUiThread(() -> {
          Intent i = new Intent(Intent.ACTION_SEND).setType(wav ? "audio/wav" : jpg ? "image/jpeg" : png ? "image/png" : safe.endsWith(".json") ? "application/json" : safe.endsWith(".kml") ? "application/vnd.google-earth.kml+xml" : "text/plain")
              .putExtra(Intent.EXTRA_STREAM, ShareProvider.uriFor(safe)).putExtra(Intent.EXTRA_SUBJECT, safe).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
          startActivity(Intent.createChooser(i, wav ? "Надіслати запис" : png ? "Зберегти картинку" : "Зберегти копію"));
        });
      } catch (Exception e) { updMsg("Не вдалося підготувати файл: " + e.getMessage()); }
    }
    @JavascriptInterface public void setWidget(String title, String line1, String line2) {
      getSharedPreferences("widget", 0).edit().putString("t", title).putString("a", line1).putString("b", line2).apply();
      RepeaterWidget.updateAll(MainActivity.this);
    }
    @JavascriptInterface public void setReminders(String json) {
      getSharedPreferences("rem", 0).edit().putString("list", json).apply();
      if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED)
        requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 2);
      Reminders.scheduleAll(MainActivity.this);
    }
    @JavascriptInterface public void radioRestoreFile(String name) { radio("restore", name, 0, false, 2); }
    @JavascriptInterface public String decodeImage(String b64) {
      try { byte[] d = android.util.Base64.decode(b64, 0); if (d.length < UvK1.PROG_SIZE) return "";
        return decodeChannels(java.util.Arrays.copyOf(d, UvK1.PROG_SIZE)).toString(); } catch (Exception e) { return ""; }
    }
    @JavascriptInterface public String importBackup(String name, String b64) {
      try {
        byte[] d = android.util.Base64.decode(b64, 0);
        if (d.length < UvK1.PROG_SIZE) return "Файл замалий: це не копія пам'яті UV-K1/K5";
        String n = "uvk1_backup_" + System.currentTimeMillis() + "_" + name.replaceAll("[^A-Za-z0-9._-]", "_").replaceAll("\\.bin$", "") + ".bin";
        Files.write(new File(getExternalFilesDir(null), n).toPath(), java.util.Arrays.copyOf(d, UvK1.PROG_SIZE));
        return "";
      } catch (Exception e) { return "Помилка: " + e.getMessage(); }
    }
    @JavascriptInterface public void atsUsb() { if (atsL != null) atsL.stop(); radio("ats", null, 0, false, 2); }
    @JavascriptInterface public void atsWifi(String h) { atsOn = false; ats().tcp(h); }
    @JavascriptInterface public void atsScan() { runOnUiThread(() -> { if (blePerm()) ats().scan(); else js("atsState(2,\"Дозвольте доступ до Bluetooth і натисніть ще раз\")"); }); }
    @JavascriptInterface public void atsBle(String a) { runOnUiThread(() -> { if (blePerm()) { atsOn = false; ats().ble(a); } }); }
    @JavascriptInterface public void atsSend(String b64) { byte[] d = android.util.Base64.decode(b64, 0); if (atsOn) termQ.add(d); else ats().send(d); }
    @JavascriptInterface public void atsStop() { atsOn = false; if (atsL != null) atsL.stop(); }
    @JavascriptInterface public void sdrNet(String h, int port) { if (h.matches("[A-Za-z0-9.-]{1,80}") && port > 0 && port < 65536) { sdrHost = h; sdrPort = port; sdrBegin(true); } }
    /** Приймач у самому телефоні: rtl_tcp запускає окремий застосунок-драйвер. */
    /** Приймач, вставлений у телефон. */
    @JavascriptInterface public void sdrOtg() { sdrBegin(false); }
    /** Застосунок відкрито вставленим приймачем. */
    @JavascriptInterface public boolean sdrPlugged() { boolean p = sdrPlug; sdrPlug = false; return p; }
    @JavascriptInterface public void sdrStop() { sdrOff(); }
    /** Водоспад: надсилати спектр 10 разів на секунду. */
    @JavascriptInterface public void sdrWater(boolean on) { sdr().wfOn = on; }
    @JavascriptInterface public void sdrView(double c, double f) { sdrX.execute(() -> sdr().view(c, f)); }
    /** Звук у декодери застосунку (FT8, SSTV, Морзе…). */
    @JavascriptInterface public void sdrToJs(boolean on, boolean mute) { sdrPcm = on; sdrMute = mute; }
    @JavascriptInterface public void sdrRec(boolean on, double f, String mode) { if (on) rec().start(f, mode.replaceAll("[^A-Z]", "")); else { rec().stop(); js("sdrRecs()"); } }
    @JavascriptInterface public void sdrAutoRec(boolean on) { sdrAuto = on; if (!on) { rec().stop(); js("sdrRecs()"); } }
    @JavascriptInterface public String sdrRecList() { JSONArray a = new JSONArray(); File[] l = rec().dir.listFiles(); if (l != null) { java.util.Arrays.sort(l, (x, y) -> y.getName().compareTo(x.getName())); for (File x : l) if (rec().f == null || !x.equals(rec().cur)) a.put(new JSONArray().put(x.getName()).put(x.length())); } return a.toString(); }
    @JavascriptInterface public void sdrRecPlay(String n) { runOnUiThread(() -> { try { if (sdrMp != null) { sdrMp.release(); sdrMp = null; } File f = sdrFile(n); if (f == null) { js("sdrPlayed()"); return; } android.media.MediaPlayer m = sdrMp = new android.media.MediaPlayer(); m.setDataSource(f.getPath()); m.setOnCompletionListener(x -> js("sdrPlayed()")); m.prepare(); m.start(); } catch (Exception e) { js("sdrPlayed()"); } }); }
    @JavascriptInterface public String satList() { JSONArray a = new JSONArray(); File[] l = satDir().listFiles(); if (l != null) { java.util.Arrays.sort(l, (x, y) -> y.getName().compareTo(x.getName())); for (File x : l) a.put(new JSONArray().put(x.getName()).put(x.length())); } return a.toString(); }
    @JavascriptInterface public void satDel(String n) { File f = satFile(n); if (f != null) f.delete(); }
    /** Рядки збереженого проходу йдуть у sdrMsg('lrr', …), наприкінці — sdrMsg('lrd', назва). */
    @JavascriptInterface public void satLoad(String n) {
      File f = satFile(n); if (f == null) return;
      new Thread(() -> { try { Lrpt l = new Lrpt(new Lrpt.Out() { public void line(int a, int y, byte[] p, long t) { js("sdrMsg('lrr','" + n + "," + a + "," + t + "," + SdrDec.b64(p) + "')"); } public void stat(int s, double h, int r, double e, double q, int g, int b) {} }); l.replay(Files.readAllBytes(f.toPath())); } catch (Exception ignored) {} js("sdrMsg('lrd','" + n + "')"); }).start();
    }
    /** Готовий знімок — у галерею, папка «Pictures/Ефір». */
    @JavascriptInterface public String satSave(String n, String data) {
      if (Build.VERSION.SDK_INT < 29) return "Потрібен Android 10 або новіший. Натисніть «Поділитися»."; n = n.replaceAll("[^A-Za-z0-9._-]", "_");
      try { android.content.ContentValues v = new android.content.ContentValues(); v.put(android.provider.MediaStore.Images.Media.DISPLAY_NAME, n); v.put(android.provider.MediaStore.Images.Media.MIME_TYPE, "image/jpeg"); v.put(android.provider.MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Ефір"); Uri u = getContentResolver().insert(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v); try (java.io.OutputStream o = getContentResolver().openOutputStream(u)) { o.write(android.util.Base64.decode(data.substring(data.indexOf(',') + 1), 0)); } return "Збережено в галерею, папка «Репітери»"; } catch (Exception e) { return "Помилка: " + e.getMessage(); }
    }
    @JavascriptInterface public void sdrRecDel(String n) { File f = sdrFile(n); if (f != null) f.delete(); }
    @JavascriptInterface public String sdrRecSave(String n) {
      if (Build.VERSION.SDK_INT < 29) return "Потрібен Android 10 або новіший"; File f = sdrFile(n); if (f == null || !f.exists()) return "Запису вже немає";
      try { android.content.ContentValues v = new android.content.ContentValues(); v.put(android.provider.MediaStore.Downloads.DISPLAY_NAME, n); v.put(android.provider.MediaStore.Downloads.MIME_TYPE, "audio/wav"); Uri u = getContentResolver().insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, v); try (java.io.OutputStream o = getContentResolver().openOutputStream(u)) { Files.copy(f.toPath(), o); } return "Збережено в «Завантаження»: " + n; } catch (Exception e) { return "Помилка: " + e.getMessage(); }
    }
    @JavascriptInterface public void sdrGain(int g) { sdrX.execute(() -> sdr().gain(g)); }
    @JavascriptInterface public void sdrHf(int v) { sdrX.execute(() -> sdr().hf = v); }
    @JavascriptInterface public void sdrPpm(int p) { sdrX.execute(() -> sdr().ppm(p)); }
    @JavascriptInterface public void sdrTune(double f, String mode, String dec, boolean audio, double sq) { sdrX.execute(() -> sdr().tune(f, mode, dec, audio, sq)); }
    @JavascriptInterface public void lanShare(boolean on) { if (on) sdrX.execute(() -> lan().share(sdr(), 1234)); else new Thread(() -> lan().stopShare()).start(); }
    /** t — уже зашифрована копія. */
    @JavascriptInterface public void lanOffer(String t) { new Thread(() -> lan().offer(t)).start(); }
    @JavascriptInterface public void lanStop() { new Thread(() -> lan().stopOffer()).start(); }
    @JavascriptInterface public void lanFind() { lan().find(); }
    @JavascriptInterface public void lanGet(String h, int p) { if (h.matches("[0-9.]{7,15}") && p > 0 && p < 65536) lan().get(h, p); }
    @JavascriptInterface public void sdrDig(String json, double thr) { sdrX.execute(() -> { try { JSONArray a = new JSONArray(json); SdrLink.Rng[] r = new SdrLink.Rng[a.length()]; for (int i = 0; i < r.length; i++) { JSONArray x = a.getJSONArray(i); r[i] = new SdrLink.Rng(x.getDouble(0), x.getDouble(1), Math.max(500, x.getDouble(2)), "FM"); } sdr().scanDig(r, thr); } catch (Exception ignored) {} }); }
    @JavascriptInterface public void sdrScan(String json, boolean listen, double thr) { sdrX.execute(() -> { try { JSONArray a = new JSONArray(json); SdrLink.Rng[] r = new SdrLink.Rng[a.length()]; for (int i = 0; i < r.length; i++) { JSONArray x = a.getJSONArray(i); r[i] = new SdrLink.Rng(x.getDouble(0), x.getDouble(1), Math.max(500, x.getDouble(2)), x.getString(3)); r[i].mute = x.optInt(4) == 1; } sdr().scan(r, listen, thr); } catch (Exception ignored) {} }); }
    @JavascriptInterface public void sdrNext() { sdr().next(); }
    @JavascriptInterface public void sdrHold(boolean h) { sdr().hold = h; }
    @JavascriptInterface public void sdrBan(String json) { try { JSONArray a = new JSONArray(json); java.util.Set<Long> s = sdr().ban; s.clear(); for (int i = 0; i < a.length(); i++) s.add(a.getLong(i)); } catch (Exception ignored) {} }
    /** Магнітне схилення, градусів на схід. */
    @JavascriptInterface public double decl(double lat, double lon) { return new android.hardware.GeomagneticField((float) lat, (float) lon, 150, System.currentTimeMillis()).getDeclination(); }
    /** Команда поворотці антени в домашній мережі. */
    @JavascriptInterface public void lanHttp(String id, String host, String path) { if (path.matches("/(s|go|turn|stop|home|set)(\\?[a-z]+=[0-9.]{1,6})?")) lanReq(id, host, path); else js("fetchFail(" + JSONObject.quote(id) + ",'хибна команда')"); }
    /** Список літаків із Virtual Radar Server. */
    @JavascriptInterface public void vrsGet(String id, String host) { lanReq(id, host, "/VirtualRadar/AircraftList.json"); }
    /** Лише адреси домашньої мережі. */
    void lanReq(String id, String host, String path) {
      new Thread(() -> {
        String r; try {
          if (!host.matches("(10\\.\\d{1,3}|192\\.168|172\\.(1[6-9]|2\\d|3[01])|127\\.\\d{1,3})\\.\\d{1,3}\\.\\d{1,3}(:\\d{1,5})?")) throw new Exception("потрібна адреса домашньої мережі, як-от 192.168.1.5");
          java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL("http://" + host + path).openConnection(); c.setConnectTimeout(4000); c.setReadTimeout(6000); c.setInstanceFollowRedirects(false);
          if (c.getResponseCode() != 200) throw new Exception(c.getResponseCode() == 401 ? "сервер просить пароль" : "сервер відповів кодом " + c.getResponseCode());
          java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream(); try (java.io.InputStream in = c.getInputStream()) { byte[] b = new byte[16384]; int n; while ((n = in.read(b)) > 0 && o.size() < 4 << 20) o.write(b, 0, n); }
          r = "fetchDone(" + JSONObject.quote(id) + "," + JSONObject.quote(o.toString("UTF-8")) + ")";
        } catch (java.io.IOException e) { r = "fetchFail(" + JSONObject.quote(id) + ",'пристрій не відповідає')"; } catch (Exception e) { r = "fetchFail(" + JSONObject.quote(id) + "," + JSONObject.quote(String.valueOf(e.getMessage())) + ")"; }
        js(r);
      }).start();
    }
    @JavascriptInterface public void mcUsb() { radio("mc", null, 0, false, 2); }
    @JavascriptInterface public void mcScan() { runOnUiThread(() -> { if (blePerm()) { mc().scan(); notePerm(); } else js("mcState(2,\"Дозвольте доступ до Bluetooth і натисніть ще раз\")"); }); }
    @JavascriptInterface public void mcBle(String a) { runOnUiThread(() -> { if (blePerm()) { mcOn = false; mc().ble(a); } }); }
    @JavascriptInterface public void btForget(String k) { runOnUiThread(() -> { if (blePerm()) { if (k.equals("mc")) mc().forget(); else mesh().forget(); } }); }
    @JavascriptInterface public void mcSend(String b64) { byte[] d = android.util.Base64.decode(b64, 0); if (mcOn) termQ.add(d); else mc().send(d); }
    @JavascriptInterface public void mcStop() { mcOn = false; if (mcL != null) mcL.stop(); }
    @JavascriptInterface public void termStart(int baud) { radio("term", null, baud, false, 2); }
    @JavascriptInterface public void termSend(String b64) { termQ.add(android.util.Base64.decode(b64, 0)); }
    @JavascriptInterface public void termReset() { termRst = true; }
    @JavascriptInterface public void termStop() { termOn = false; }
    @JavascriptInterface public void espFlash(String json) { radio("espflash", json, 0, false, 2); }
    @JavascriptInterface public void fwExpect(String m) { fwModel = m; }
    /** Завантажує файли прошивки з GitHub. mode: esp — розібрати для ESP32, bin — віддати файли .bin рації. */
    @JavascriptInterface public void fwGet(String json) {
      new Thread(() -> {
        String id = ""; try {
          JSONObject q = new JSONObject(json); id = q.getString("id"); JSONArray u = q.getJSONArray("files"); FwPack p = new FwPack();
          for (int i = 0; i < u.length(); i++) {
            JSONObject x = u.getJSONObject(i); String url = x.getString("u"); if (!url.matches("https://(github\\.com|raw\\.githubusercontent\\.com)/.*")) throw new Exception("Дозволено лише файли з GitHub");
            byte[] b; try { b = httpGet(url); } catch (java.io.IOException e) { throw new Exception("Файл не завантажився. Перевірте інтернет."); } if (!x.optString("sha").isEmpty() && !sha256(b).equals(x.getString("sha"))) throw new Exception("Файл завантажився пошкодженим. Спробуйте ще раз."); p.add(x.getString("n"), b);
          }
          js("fwGot(" + JSONObject.quote(id) + "," + (q.getString("mode").equals("esp") ? fwPlanJson(p) : fwBinsJson(p)) + ",'')");
        } catch (Throwable e) { js("fwGot(" + JSONObject.quote(id) + ",null," + JSONObject.quote(e instanceof OutOfMemoryError ? "Бракує пам'яті телефона" : e instanceof java.io.EOFException || e instanceof java.util.zip.ZipException ? "Архів пошкоджений або обрізаний" : String.valueOf(e.getMessage())) + ")"); }
      }).start();
    }
    @JavascriptInterface public void fwClear() { fwPack = new FwPack(); fwOpts = null; }
    @JavascriptInterface public String fwPut(String name, String b64) { try { if (fwPack == null) fwClear(); fwPack.add(name, android.util.Base64.decode(b64, 0)); return ""; } catch (Throwable e) { return "Не вдалося прочитати " + name + ": файл пошкоджений або завеликий"; } }
    @JavascriptInterface public String fwLocal(String mode) { try { FwPack p = fwPack; fwPack = null; return mode.equals("esp") ? fwPlanJson(p) : fwBinsJson(p); } catch (Throwable e) { return "null"; } }
    @JavascriptInterface public String espList() { JSONArray a = new JSONArray(); File[] l = espDir().listFiles((d, n) -> n.endsWith(".bin")); if (l != null) for (File f : l) try { a.put(new JSONObject().put("n", f.getName()).put("s", f.length()).put("t", f.lastModified())); } catch (Exception ignored) {} return a.toString(); }
    @JavascriptInterface public void espDel(String n) { espFile(n).delete(); }
    @JavascriptInterface public void espShare(String n) {
      try { File d = new File(getCacheDir(), "share"); d.mkdirs(); File t = new File(d, n); Files.copy(espFile(n).toPath(), t.toPath(), java.nio.file.StandardCopyOption.REPLACE_EXISTING);
        runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("application/octet-stream").putExtra(Intent.EXTRA_STREAM, ShareProvider.uriFor(n)).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), "Зберегти копію прошивки")));
      } catch (Exception e) { updMsg("Не вдалося підготувати файл: " + e.getMessage()); }
    }
    @JavascriptInterface public void espCancel() { espStop = true; }
    @JavascriptInterface public void meshStart() { notePerm(); radio("mesh", null, 0, false, 2); }
    /** Послідовні порти, на яких може бути плата LoRa: [ім'я, код]. Кабелі рацій (CH340, PL2303) не чіпаємо. Порожньо, коли порт зайнятий. */
    @JavascriptInterface public String meshUsb() {
      JSONArray a = new JSONArray(); if (busy) return "null";
      try { for (UsbSerialDriver x : UsbSerialProber.getDefaultProber().findAllDrivers((UsbManager) getSystemService(Context.USB_SERVICE))) { android.hardware.usb.UsbDevice d = x.getDevice(); int v = d.getVendorId(), p = d.getProductId(); if (v == 0x10C4 || v == 0x303A || v == 0x239A || v == 0x2886 || v == 0x1A86 && p == 0x55D4) a.put(new JSONArray().put(d.getDeviceName()).put(String.format("%04X:%04X", v, p))); } } catch (Exception ignored) {}
      return a.toString();
    }
    @JavascriptInterface public void meshUsbStart(String name) { runOnUiThread(() -> { if (busy) return; meshPick = name; radio("mesh", null, 0, false, 2); }); }
    @JavascriptInterface public void meshSend(String b64) {
      byte[] d = android.util.Base64.decode(b64, 0);
      if (meshOn) { byte[] f = new byte[d.length + 4]; f[0] = (byte) 0x94; f[1] = (byte) 0xC3; f[2] = (byte) (d.length >> 8); f[3] = (byte) d.length; System.arraycopy(d, 0, f, 4, d.length); meshQ.add(f); }
      else mesh().send(d);
    }
    @JavascriptInterface public void meshStop() { meshOn = false; mesh().stop(); }
    @JavascriptInterface public void meshWifi(String host) { meshOn = false; notePerm(); mesh().wifi(host); MeshService.begin(MainActivity.this); }
    /** Сторінка завантажилась: віддаємо стан зв'язку й усе, що прийшло без неї. */
    @JavascriptInterface public void meshReady() {
      runOnUiThread(() -> {
        synchronized (MeshService.pending) { MeshService.ui = MainActivity.this; for (String x : MeshService.pending) web.evaluateJavascript(x, null); MeshService.pending.clear(); }
        if (MeshService.up) web.evaluateJavascript("meshState(1," + JSONObject.quote(MeshService.how) + ")", null);
      });
    }
    @JavascriptInterface public boolean meshBg() { return MeshService.bg(MainActivity.this); }
    @JavascriptInterface public void meshSetBg(boolean v) {
      getSharedPreferences("mesh", 0).edit().putBoolean("bg", v).apply();
      if (!v) MeshService.end(MainActivity.this); else if (MeshService.up || meshOn) { notePerm(); MeshService.begin(MainActivity.this); }
    }
    @JavascriptInterface public void meshWatch(String s) { notePerm(); MeshService.watchCfg(MainActivity.this, s); }
    /** USB: кадри розбирає сторінка, тож для стеження віддає їх сюди. */
    @JavascriptInterface public void meshFeed(String b64) { MeshService.feed(MainActivity.this, android.util.Base64.decode(b64, 0)); }
    @JavascriptInterface public void meshTick() { MeshService.watch.tick(System.currentTimeMillis(), MeshService.out(MainActivity.this)); MeshService.status(MainActivity.this, false); }
    @JavascriptInterface public void meshUnread(int n) { MeshService.unread = n; MeshService.status(MainActivity.this, true); }
    @JavascriptInterface public void meshLinkState(boolean on) { MeshService.linkState(MainActivity.this, on); }
    @JavascriptInterface public void meshMsg(String key, String t, String x, String sig) { MeshService.msg(MainActivity.this, key, t, x, sig); }
    /** Межа, нижче якої радіо не розбирає сигнал на вибраній швидкості. */
    @JavascriptInterface public void meshLim(double snr) { getSharedPreferences("mesh", 0).edit().putInt("lim", (int) Math.round(snr * 10)).apply(); }
    @JavascriptInterface public void meshSeen(String key) { MeshService.seen(MainActivity.this, key); }
    @JavascriptInterface public boolean noteOk() { return MeshService.canNote(MainActivity.this); }
    @JavascriptInterface public void noteOpen() { runOnUiThread(() -> { try { startActivity(new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE", getPackageName())); } catch (Exception e) { js("alert('Відкрийте налаштування телефона → Застосунки → Репітери → Сповіщення й увімкніть їх.')"); } }); }
    @JavascriptInterface public void alertCfg(String s) { runOnUiThread(() -> { AlertService.config(MainActivity.this, s); if (AlertService.want(MainActivity.this)) notePerm(); }); }
    @JavascriptInterface public String alertState() { return AlertService.state(); }
    @JavascriptInterface public void alertTest(boolean red) { AlertService.tell(MainActivity.this, red ? "red" : "yel", "ПЕРЕВІРКА, тривоги немає", "Так звучатиме " + (red ? "червоний" : "жовтий") + " рівень.", "Це перевірка. Тривоги немає.", null); }
    @JavascriptInterface public boolean alertBat() { try { return Build.VERSION.SDK_INT < 23 || ((android.os.PowerManager) getSystemService(Context.POWER_SERVICE)).isIgnoringBatteryOptimizations(getPackageName()); } catch (Throwable e) { return true; } }
    @JavascriptInterface public void alertBatOpen() { runOnUiThread(() -> { try { startActivity(new Intent("android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS")); } catch (Exception e) { js("alert('Відкрийте налаштування батареї вручну')"); } }); }
    @JavascriptInterface public void meshNote(String t, String x) { MeshService.note(MainActivity.this, t, x); }
    @JavascriptInterface public void meshScan() { runOnUiThread(() -> { if (blePerm()) { mesh().scan(); notePerm(); } }); }
    @JavascriptInterface public void meshAgain() { runOnUiThread(() -> { if (blePerm()) { meshOn = false; mesh().again(); MeshService.begin(MainActivity.this); } }); }
    /** Запасний шлях: PIN просимо тут. Після короткого пошуку Android показує справжнє вікно, а не сповіщення. */
    @JavascriptInterface public void meshHere(String a) { runOnUiThread(() -> { if (!blePerm()) return; mesh().stop(); meshOn = false; android.bluetooth.BluetoothAdapter ad = android.bluetooth.BluetoothAdapter.getDefaultAdapter(); try { ad.startDiscovery(); } catch (Exception ignored) {}
      new android.os.Handler(getMainLooper()).postDelayed(() -> { try { ad.cancelDiscovery(); } catch (Exception ignored) {} BtPair.here = true; mesh().ble(a); MeshService.begin(MainActivity.this); }, 1200); }); }
    @JavascriptInterface public void meshAlias(String j) { MeshService.aliases(MainActivity.this, j); }
    @JavascriptInterface public void meshRemove(String a) { runOnUiThread(() -> { if (blePerm()) mesh().remove(a, ok -> js("meshGone(" + JSONObject.quote(a) + "," + ok + ")")); else js("meshGone(" + JSONObject.quote(a) + ",false)"); }); }
    @JavascriptInterface public String meshKnown() { return mesh().known(); }
    @JavascriptInterface public String meshUp() { return MeshService.up ? MeshService.how : ""; }
    @JavascriptInterface public void meshBle(String addr) { runOnUiThread(() -> { if (blePerm()) { meshOn = false; mesh().ble(addr); MeshService.begin(MainActivity.this); if (MeshService.up) notePerm(); } }); }
    @JavascriptInterface public void screenStart() { radio("screen", null, 0, false, 2); }
    @JavascriptInterface public void screenStop() { scrOn = false; }
    @JavascriptInterface public void rssiStart() { radio("rssi", null, 0, false, 2); }
    @JavascriptInterface public void rssiStop() { rssiOn = false; }
    @JavascriptInterface public void settingsRead() { radio("setread", null, 0, false, 2); }
    @JavascriptInterface public void settingsWrite(String b64) { radio("setwrite", b64, 0, false, 2); }
    @JavascriptInterface public void flashFirmware(String b64) { radio("flash", b64, 0, false, 2); }
    @JavascriptInterface public void fwAssets(String j) { radio("assets", j, 0, false, 2); }
    @JavascriptInterface public void fwSlot(String j) { radio("slot", j, 0, false, 2); }
    @JavascriptInterface public String assetB64(String name) {
      if (!name.matches("fw/[A-Za-z0-9._-]+")) return "";
      try (java.io.InputStream in = getAssets().open(name)) { java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream(); byte[] b = new byte[8192]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); return android.util.Base64.encodeToString(o.toByteArray(), android.util.Base64.NO_WRAP); }
      catch (Exception e) { return ""; }
    }
    @JavascriptInterface public void fwSlots() { radio("slots", null, 0, false, 2); }
    /** Копія рації цілком — для загального файлу копії застосунку. */
    @JavascriptInterface public String backupB64(String name) {
      try { if (!name.startsWith("uvk1_backup_") || name.contains("/")) return ""; return android.util.Base64.encodeToString(Files.readAllBytes(new File(getExternalFilesDir(null), name).toPath()), android.util.Base64.NO_WRAP); } catch (Exception e) { return ""; }
    }
    @JavascriptInterface public String listBackups() {
      JSONArray a = new JSONArray();
      File[] bs = getExternalFilesDir(null).listFiles((d, n) -> n.startsWith("uvk1_backup_"));
      if (bs != null) { java.util.Arrays.sort(bs); for (File f : bs) try { a.put(new JSONObject().put("name", f.getName()).put("time", f.lastModified()).put("size", f.length())); } catch (Exception ignored) {} }
      return a.toString();
    }
    @JavascriptInterface public void deleteBackup(String name) {
      File f = new File(getExternalFilesDir(null), name);
      if (name.startsWith("uvk1_backup_") && !name.contains("/")) f.delete();
    }
    /** Копіює резервну копію в «Завантаження» (Android 10+). */
    @JavascriptInterface public String exportBackup(String name) {
      try {
        if (!name.startsWith("uvk1_backup_") || name.contains("/")) return "Невірна назва";
        File f = new File(getExternalFilesDir(null), name);
        if (Build.VERSION.SDK_INT < 29) return "Потрібен Android 10+. Файл лежить у: " + f.getAbsolutePath();
        android.content.ContentValues v = new android.content.ContentValues();
        v.put(android.provider.MediaStore.Downloads.DISPLAY_NAME, name);
        v.put(android.provider.MediaStore.Downloads.MIME_TYPE, "application/octet-stream");
        Uri u = getContentResolver().insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        try (java.io.OutputStream o = getContentResolver().openOutputStream(u)) { o.write(Files.readAllBytes(f.toPath())); }
        return "Збережено в «Завантаження»: " + name;
      } catch (Exception e) { return "Помилка: " + e.getMessage(); }
    }
    /** Текстовий файл (скетч) у «Завантаження». "" — Android до 10: тоді JS відкриває «Надіслати». */
    @JavascriptInterface public String saveText(String name, String text) {
      if (Build.VERSION.SDK_INT < 29) return "";
      try {
        String safe = name.replaceAll("[^A-Za-z0-9._-]", "_");
        android.content.ContentValues v = new android.content.ContentValues();
        v.put(android.provider.MediaStore.Downloads.DISPLAY_NAME, safe);
        v.put(android.provider.MediaStore.Downloads.MIME_TYPE, "application/octet-stream");
        Uri u = getContentResolver().insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        if (u == null) return "Помилка: немає доступу до «Завантажень»";
        try (java.io.OutputStream o = getContentResolver().openOutputStream(u)) { o.write(text.getBytes(java.nio.charset.StandardCharsets.UTF_8)); }
        return "Збережено в «Завантаження»: " + safe;
      } catch (Exception e) { return "Помилка: " + e.getMessage(); }
    }
    @JavascriptInterface public void torch(boolean on) {
      try {
        android.hardware.camera2.CameraManager cm = (android.hardware.camera2.CameraManager) getSystemService(Context.CAMERA_SERVICE);
        for (String id : cm.getCameraIdList()) {
          Boolean fl = cm.getCameraCharacteristics(id).get(android.hardware.camera2.CameraCharacteristics.FLASH_INFO_AVAILABLE);
          if (fl != null && fl) { cm.setTorchMode(id, on); return; }
        }
      } catch (Exception ignored) {}
    }
    @JavascriptInterface public int battery() {
      android.os.BatteryManager bm = (android.os.BatteryManager) getSystemService(Context.BATTERY_SERVICE);
      return bm.getIntProperty(android.os.BatteryManager.BATTERY_PROPERTY_CAPACITY);
    }
    @JavascriptInterface public void keepOn(boolean on) {
      runOnUiThread(() -> { if (on) getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); });
    }
    @JavascriptInterface public String tileCacheInfo() {
      long[] t = {0, 0}; sizeOf(new File(getFilesDir(), "tiles"), t);
      return t[0] + " тайлів, " + (t[1] / 1048576) + " МБ";
    }
    @JavascriptInterface public void clearTiles() { delTree(new File(getFilesDir(), "tiles")); }
    /** Висоти точок (м) за відкритими тайлами рельєфу Terrarium (AWS Open Data). */
    @JavascriptInterface public void meshClosed(int mask) { getSharedPreferences("mesh", 0).edit().putInt("closed", mask).apply(); }
    /** Чи є висоти для всіх точок у пам'яті телефона (тоді інтернет не потрібен). */
    @JavascriptInterface public boolean elevHave(String json) { return elevHaveZ(json, 12); }
    /** Те саме для рельєфу іншої детальності: z від 6 (грубо, великі відстані) до 12. */
    @JavascriptInterface public boolean elevHaveZ(String json, int z) {
      try { JSONArray a = new JSONArray(json); for (int i = 0; i < a.length(); i++) { JSONArray p = a.getJSONArray(i); int[] t = txy(p.getDouble(0), p.getDouble(1), z); if (!elevFile(z, t[0], t[1]).exists()) return false; } return true; } catch (Exception e) { return false; }
    }
    /** Завантажує рельєф області (відкриті дані AWS Terrain Tiles) для роботи без інтернету. */
    @JavascriptInterface public void areaGet(double la, double lo, double km) {
      if (areaOn) return; areaOn = true;
      new Thread(() -> {
        int done = 0, all = 0, bad = 0; double dl = km / 111.2, dg = km / (111.2 * Math.cos(Math.toRadians(la)));
        java.util.ArrayList<int[]> l = new java.util.ArrayList<>();
        for (int z = 6; z <= 12; z++) { int[] a = txy(la + dl, lo - dg, z), b = txy(la - dl, lo + dg, z); for (int x = a[0]; x <= b[0]; x++) for (int y = a[1]; y <= b[1]; y++) if (!elevFile(z, x, y).exists()) l.add(new int[]{z, x, y}); }
        all = l.size();
        for (int[] t : l) {
          if (!areaOn) break;
          try { byte[] d = httpGet("https://s3.amazonaws.com/elevation-tiles-prod/terrarium/" + t[0] + "/" + t[1] + "/" + t[2] + ".png"); File f = elevFile(t[0], t[1], t[2]), q = new File(f.getPath() + ".p"); f.getParentFile().mkdirs(); try (FileOutputStream o = new FileOutputStream(q)) { o.write(d); } q.renameTo(f); }
          catch (Exception e) { if (++bad > 12) break; }
          if (++done % 4 == 0) js("areaState(" + done + "," + all + ",0,0)");
        }
        boolean cancel = !areaOn; areaOn = false; js("areaState(" + done + "," + all + "," + bad + "," + (cancel ? 2 : 1) + ")");
      }).start();
    }
    @JavascriptInterface public void areaStop() { areaOn = false; }
    @JavascriptInterface public void elevations(String json) { elevationsZ(json, 12); }
    @JavascriptInterface public void elevationsZ(String json, int z) {
      new Thread(() -> {
        try {
          JSONArray pts = new JSONArray(json), out = new JSONArray();
          java.util.HashMap<String, android.graphics.Bitmap> mem = new java.util.HashMap<>();
          int n = 1 << z;
          for (int i = 0; i < pts.length(); i++) {
            JSONArray p = pts.getJSONArray(i);
            double la = p.getDouble(0), lo = p.getDouble(1);
            double xf = (lo + 180) / 360 * n, lr = Math.toRadians(la);
            double yf = (1 - Math.log(Math.tan(lr) + 1 / Math.cos(lr)) / Math.PI) / 2 * n;
            int tx = (int) xf, ty = (int) yf, px = (int) ((xf - tx) * 256), py = (int) ((yf - ty) * 256);
            String key = z + "/" + tx + "/" + ty;
            android.graphics.Bitmap bm = mem.get(key);
            if (bm == null) {
              File f = new File(getFilesDir(), "elev/" + key + ".png");
              if (!f.exists()) {
                f.getParentFile().mkdirs();
                byte[] d = httpGet("https://s3.amazonaws.com/elevation-tiles-prod/terrarium/" + key + ".png");
                try (FileOutputStream o = new FileOutputStream(f)) { o.write(d); }
              }
              bm = android.graphics.BitmapFactory.decodeFile(f.getAbsolutePath());
              mem.put(key, bm);
            }
            int c = bm.getPixel(Math.min(255, px), Math.min(255, py));
            double h = (((c >> 16) & 0xff) * 256 + ((c >> 8) & 0xff) + (c & 0xff) / 256.0) - 32768;
            out.put(Math.round(h * 10) / 10.0);
          }
          final String js = out.toString();
          runOnUiThread(() -> web.evaluateJavascript("elevDone(" + js + ")", null));
        } catch (Throwable e) {
          final String m = JSONObject.quote(String.valueOf(e.getMessage()));
          runOnUiThread(() -> web.evaluateJavascript("elevFail(" + m + ")", null));
        }
      }).start();
    }
    @JavascriptInterface public void dial(String n) {
      runOnUiThread(() -> startActivity(new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + n))));
    }
  }
}
