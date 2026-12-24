package android.os;

import java.util.*;
import java.util.concurrent.*;
import ua.ham.repeaters.pc.Host;

public class Handler {
  final List<Object[]> l = new ArrayList<>(); public Handler(Looper x) {} public boolean post(Runnable r) { return postDelayed(r, 0); }
  public boolean postDelayed(Runnable r, long ms) { Object[] e = {r, null}; synchronized (l) { l.add(e); e[1] = Host.main.schedule(() -> { synchronized (l) { if (!l.remove(e)) return; } try { r.run(); } catch (Throwable t) { Host.log(t); } }, ms, TimeUnit.MILLISECONDS); } return true; }
  public void removeCallbacks(Runnable r) { synchronized (l) { l.removeIf(e -> { if (e[0] != r) return false; ((Future<?>) e[1]).cancel(false); return true; }); } }
}
