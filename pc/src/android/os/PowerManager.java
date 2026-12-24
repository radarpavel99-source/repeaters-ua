package android.os;

import ua.ham.repeaters.pc.Host;

/** Не дає комп'ютеру заснути, поки працює приймач. */
public class PowerManager { public static final int PARTIAL_WAKE_LOCK = 1; public WakeLock newWakeLock(int f, String t) { return new WakeLock(); } public static class WakeLock { boolean h; public void acquire(long ms) { h = true; Host.awake(true); } public boolean isHeld() { return h; } public void release() { h = false; Host.awake(false); } } }
