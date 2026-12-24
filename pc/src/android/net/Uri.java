package android.net;

import java.net.URI;
import java.util.*;

public class Uri {
  final String s; Uri(String s) { this.s = s; } public static Uri parse(String s) { return new Uri(s); } @Override public String toString() { return s; }
  public static String encode(String s) { try { return java.net.URLEncoder.encode(s, "UTF-8").replace("+", "%20"); } catch (java.io.UnsupportedEncodingException e) { return s; } }
  public String getScheme() { int i = s.indexOf(':'); return i < 0 ? null : s.substring(0, i); } public String getHost() { return URI.create(s).getHost(); } public String getQuery() { return URI.create(s).getQuery(); }
  public List<String> getPathSegments() { List<String> l = new ArrayList<>(); String p = URI.create(s).getPath(); if (p != null) for (String x : p.split("/")) if (!x.isEmpty()) l.add(x); return l; } public String getLastPathSegment() { List<String> l = getPathSegments(); return l.isEmpty() ? null : l.get(l.size() - 1); }
}
