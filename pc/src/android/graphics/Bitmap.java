package android.graphics;

import java.awt.image.BufferedImage;

public class Bitmap {
  public enum Config { ARGB_8888 } public enum CompressFormat { PNG } final BufferedImage b; Bitmap(BufferedImage b) { this.b = b; }
  public static Bitmap createBitmap(int[] c, int w, int h, Config f) { BufferedImage b = new BufferedImage(w, h, BufferedImage.TYPE_INT_ARGB); b.setRGB(0, 0, w, h, c, 0, w); return new Bitmap(b); }
  public int getPixel(int x, int y) { return b.getRGB(x, y); } public void getPixels(int[] c, int o, int s, int x, int y, int w, int h) { b.getRGB(x, y, w, h, c, o, s); } public int getWidth() { return b.getWidth(); } public int getHeight() { return b.getHeight(); }
  public boolean compress(CompressFormat f, int q, java.io.OutputStream o) { try { return javax.imageio.ImageIO.write(b, "png", o); } catch (java.io.IOException e) { return false; } }
}
