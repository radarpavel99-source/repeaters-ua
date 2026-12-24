package android.media;

import java.io.*;
import javax.sound.sampled.*;
import ua.ham.repeaters.pc.Host;

public class MediaPlayer {
  public interface OnCompletionListener { void onCompletion(MediaPlayer m); } File f; OnCompletionListener c; volatile boolean stop;
  public void setDataSource(String p) { f = new File(p); } public void setOnCompletionListener(OnCompletionListener l) { c = l; } public void prepare() throws IOException { if (!f.exists()) throw new FileNotFoundException(); } public void release() { stop = true; }
  public void start() { Thread t = new Thread(() -> { try (AudioInputStream i = AudioSystem.getAudioInputStream(f); SourceDataLine l = AudioSystem.getSourceDataLine(i.getFormat())) { l.open(i.getFormat(), 19200); l.start(); byte[] b = new byte[4800]; int n; while (!stop && (n = i.read(b)) > 0) l.write(b, 0, n); if (!stop) l.drain(); } catch (Exception e) { Host.log(e); } if (!stop && c != null) Host.ui(() -> c.onCompletion(this)); }, "wav"); t.setDaemon(true); t.start(); }
}
