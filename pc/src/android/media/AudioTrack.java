package android.media;

import javax.sound.sampled.*;

public class AudioTrack {
  public static final int MODE_STREAM = 1, WRITE_NON_BLOCKING = 1; final SourceDataLine l;
  public AudioTrack(AudioAttributes a, AudioFormat f, int size, int mode, int id) { try { javax.sound.sampled.AudioFormat q = new javax.sound.sampled.AudioFormat(f.r, 16, 1, true, false); l = AudioSystem.getSourceDataLine(q); l.open(q, size); } catch (LineUnavailableException | IllegalArgumentException e) { throw new IllegalStateException(e); } }
  public void play() { l.start(); } public void flush() { l.flush(); } public void release() { l.stop(); l.close(); }
  public int write(short[] a, int o, int n, int m) { if (!l.isOpen()) return -1; int k = Math.min(n, l.available() / 2); byte[] b = new byte[2 * k]; for (int i = 0; i < k; i++) { b[2 * i] = (byte) a[o + i]; b[2 * i + 1] = (byte) (a[o + i] >> 8); } return l.write(b, 0, b.length) / 2; }
}
