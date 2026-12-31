// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.util.*;

/** Порівнює список тривог усієї країни з вибраними районами. Місце людини нікуди не йде: вибір лишається тут. Без Android, щоб перевіряти окремо. */
class AlertCore {
  interface Out { void start(String name, boolean red, boolean harder, long since); void eased(String name); void end(String name, long since); void lost(long ms); void back(); }
  /** k — ключ у Нептуні, n — назва, o — область, all — стежити за всією областю. */
  static class Area { String k, n, o; boolean all; }
  static class On { boolean red; long since; int miss; }
  static final long LOST = 180000, STALE = 3 * 3600000L;
  final List<Area> areas = new ArrayList<>(); final Map<String, On> on = new LinkedHashMap<>(); long okAt, from; boolean lost, stale;

  void config(JSONArray a) throws JSONException {
    areas.clear(); Set<String> ks = new HashSet<>(); for (int i = 0; i < a.length() && i < 30; i++) { JSONObject x = a.getJSONObject(i); Area r = new Area(); r.k = x.getString("k"); r.n = x.getString("n"); r.o = x.optString("o"); r.all = x.optBoolean("all"); areas.add(r); ks.add(r.k); }
    on.keySet().retainAll(ks);
  }
  String save() { try { JSONObject o = new JSONObject(); for (Map.Entry<String, On> e : on.entrySet()) o.put(e.getKey(), new JSONObject().put("r", e.getValue().red).put("s", e.getValue().since)); return o.toString(); } catch (JSONException e) { return "{}"; } }
  void load(String s) { try { JSONObject o = new JSONObject(s); for (Iterator<String> i = o.keys(); i.hasNext(); ) { String k = i.next(); JSONObject x = o.getJSONObject(k); On v = new On(); v.red = x.optBoolean("r", true); v.since = x.optLong("s"); on.put(k, v); } } catch (JSONException ignored) {} }

  static long time(String s) { try { return java.time.OffsetDateTime.parse(s).toInstant().toEpochMilli(); } catch (Exception e) { return 0; } }
  private static On best(On b, JSONObject x) { boolean red = !"yellow".equals(x.optString("level")); long s = time(x.optString("since")); if (b == null) { b = new On(); b.red = red; b.since = s; } else { b.red |= red; if (s > 0 && (b.since == 0 || s < b.since)) b.since = s; } return b; }

  /** Відповідь Нептуна. Неповна чи дивна відповідь — помилка, а не «відбій». */
  void feed(String body, long now, Out out) throws JSONException {
    JSONObject j = new JSONObject(body); JSONArray r = j.getJSONArray("raions"), o = j.getJSONArray("oblasts"); long upd = time(j.optString("updatedAt")); stale = upd == 0 || now - upd > STALE;
    okAt = now; if (lost) { lost = false; out.back(); }
    for (Area a : areas) {
      On v = null;
      for (int i = 0; i < r.length(); i++) { JSONObject x = r.getJSONObject(i); if (a.all ? a.o.equals(x.optString("oblast")) : a.k.equals(x.optString("key"))) v = best(v, x); }
      for (int i = 0; i < o.length(); i++) { JSONObject x = o.getJSONObject(i); String n = x.optString("name"); if (a.k.equals(x.optString("key")) || n.equals(a.o)) v = best(v, x); }
      On w = on.get(a.k);
      if (v != null) {
        if (w == null) { on.put(a.k, v); if (v.since == 0) v.since = now; out.start(a.n, v.red, false, v.since); }
        else { w.miss = 0; if (v.red && !w.red) { w.red = true; out.start(a.n, true, true, w.since); } else if (!v.red && w.red) { w.red = false; out.eased(a.n); } }
      } else if (w != null && ++w.miss >= 2) { on.remove(a.k); out.end(a.n, w.since); } // відбій лише після двох відповідей поспіль
    }
  }
  /** Викликати після невдалого запиту: довго немає даних — людина має знати, що мовчання нічого не означає. */
  void fail(long now, Out out) { if (from == 0) from = now; long t = Math.max(okAt, from); if (!lost && now - t > LOST) { lost = true; out.lost(now - t); } }
}
