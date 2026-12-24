package android.os;

public class Build { public static final String MANUFACTURER = "", MODEL = System.getProperty("os.name"); public static class VERSION { public static final int SDK_INT = v(); public static final String RELEASE = "немає, це ПК, " + System.getProperty("os.name"); static int v() { return 34; } } }
