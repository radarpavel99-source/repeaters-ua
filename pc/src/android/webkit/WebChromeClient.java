package android.webkit;

import android.net.Uri;

public class WebChromeClient { public static class FileChooserParams {} public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) { return false; } public void onPermissionRequest(PermissionRequest r) {} public void onGeolocationPermissionsShowPrompt(String o, GeolocationPermissions.Callback cb) {} }
