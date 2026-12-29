package android.webkit;

import java.io.InputStream;

public class WebResourceResponse { public final String mime; public final int code; public final InputStream in; public WebResourceResponse(String m, String e, InputStream i) { this(m, e, 200, "OK", null, i); } public WebResourceResponse(String m, String e, int c, String r, java.util.Map<String, String> h, InputStream i) { mime = m; code = c; in = i; } public InputStream getData() { return in; } }
