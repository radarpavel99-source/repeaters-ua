package android.webkit;

import android.net.Uri;

public class WebChromeClient { public static class FileChooserParams {} public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) { return false; } public void onPermissionRequest(PermissionRequest r) {} public void onGeolocationPermissionsShowPrompt(String o, GeolocationPermissions.Callback cb) {}  public boolean onJsAlert(WebView v, String u, String m, JsResult r) { return false; } public boolean onJsConfirm(WebView v, String u, String m, JsResult r) { return false; } public boolean onJsPrompt(WebView v, String u, String m, String d, JsPromptResult r) { return false; } }
