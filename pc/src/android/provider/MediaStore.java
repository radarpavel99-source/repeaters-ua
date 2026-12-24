package android.provider;

import android.net.Uri;

public class MediaStore { public static class Downloads { public static final String DISPLAY_NAME = "_display_name", MIME_TYPE = "mime", RELATIVE_PATH = "path"; public static final Uri EXTERNAL_CONTENT_URI = Uri.parse("media:downloads"); } public static class Images { public static class Media { public static final String DISPLAY_NAME = "_display_name", MIME_TYPE = "mime", RELATIVE_PATH = "path"; public static final Uri EXTERNAL_CONTENT_URI = Uri.parse("media:images"); } } }
