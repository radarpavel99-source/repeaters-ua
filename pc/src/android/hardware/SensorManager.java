package android.hardware;

public class SensorManager { public static final int SENSOR_DELAY_UI = 2; public Sensor getDefaultSensor(int t) { return null; } public boolean registerListener(SensorEventListener l, Sensor s, int d) { return false; } public void unregisterListener(SensorEventListener l) {} public static void getRotationMatrixFromVector(float[] r, float[] v) {} public static float[] getOrientation(float[] r, float[] v) { return v; } }
