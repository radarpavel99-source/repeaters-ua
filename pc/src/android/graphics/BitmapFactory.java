package android.graphics;

public class BitmapFactory { public static Bitmap decodeFile(String p) { try { java.awt.image.BufferedImage b = javax.imageio.ImageIO.read(new java.io.File(p)); return b == null ? null : new Bitmap(b); } catch (java.io.IOException e) { return null; } } }
