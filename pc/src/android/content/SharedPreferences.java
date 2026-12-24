package android.content;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import org.json.JSONObject;
import ua.ham.repeaters.pc.Host;

public class SharedPreferences {
  final File f; JSONObject j = new JSONObject(); SharedPreferences(File f) { this.f = f; try { if (f.exists()) j = new JSONObject(new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8)); } catch (Exception e) { Host.log(e); } }
  public synchronized String getString(String k, String d) { return j.has(k) ? j.getString(k) : d; } public synchronized boolean getBoolean(String k, boolean d) { return j.optBoolean(k, d); } public synchronized int getInt(String k, int d) { return j.optInt(k, d); } public Editor edit() { return new Editor(); }
  public class Editor { final JSONObject n = new JSONObject(); public Editor putString(String k, String v) { n.put(k, v == null ? JSONObject.NULL : v); return this; } public Editor putBoolean(String k, boolean v) { n.put(k, v); return this; } public Editor putInt(String k, int v) { n.put(k, v); return this; }
    public void apply() { synchronized (SharedPreferences.this) { for (String k : n.keySet()) if (n.isNull(k)) j.remove(k); else j.put(k, n.get(k)); try { Path t = Paths.get(f.getPath() + ".tmp"); Files.write(t, j.toString().getBytes(StandardCharsets.UTF_8)); Files.move(t, f.toPath(), StandardCopyOption.REPLACE_EXISTING); } catch (Exception e) { Host.log(e); } } } }
}
