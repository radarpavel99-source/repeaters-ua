package android.webkit;

import android.content.Context;
import ua.ham.repeaters.pc.Host;

public class WebView {
  WebViewClient c; public WebView(Context x) {} public WebSettings getSettings() { return new WebSettings(); } public void addJavascriptInterface(Object o, String n) { Host.bridge = o; } public void setWebViewClient(WebViewClient w) { if (Host.client == null) Host.client = w; } public void setWebChromeClient(WebChromeClient w) {} public void loadUrl(String u) {} public void loadDataWithBaseURL(String a, String b, String d, String e, String f) {}
  public void evaluateJavascript(String s, ValueCallback<String> cb) { Host.js(s); } public android.print.PrintDocumentAdapter createPrintDocumentAdapter(String t) { return null; } public static android.content.pm.PackageInfo getCurrentWebViewPackage() { android.content.pm.PackageInfo p = new android.content.pm.PackageInfo(); p.versionName = "ПК"; return p; }
}
