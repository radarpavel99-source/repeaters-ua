package android.hardware;

/** На ПК компаса немає, тож і поправка не потрібна. */
public class GeomagneticField { public GeomagneticField(float lat, float lon, float alt, long t) {} public float getDeclination() { return 0; } }
