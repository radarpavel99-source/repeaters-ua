// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

/** Мінімальне читання protobuf: проходить поля повідомлення без схеми. */
final class Pb {
  static final class F { int n, t, a, b; long v; }
  static int walk(byte[] u, int[] p, int end, F f) {
    if (p[0] >= end) return 0;
    long k = vint(u, p, end); f.n = (int) (k >>> 3); f.t = (int) (k & 7);
    if (f.t == 0) f.v = vint(u, p, end);
    else if (f.t == 2) { long l = vint(u, p, end); if (l < 0 || l > end - p[0]) return 0; f.a = p[0]; f.b = p[0] + (int) l; p[0] = f.b; }
    else if (f.t == 5) { if (p[0] + 4 > end) return 0; f.v = (u[p[0]] & 255L) | (u[p[0] + 1] & 255L) << 8 | (u[p[0] + 2] & 255L) << 16 | (u[p[0] + 3] & 255L) << 24; p[0] += 4; }
    else if (f.t == 1) { if (p[0] + 8 > end) return 0; p[0] += 8; } else return 0;
    return 1;
  }
  static long vint(byte[] u, int[] p, int end) { long r = 0; int s = 0; while (p[0] < end && s < 64) { int b = u[p[0]++]; r |= (b & 127L) << s; if (b >= 0) break; s += 7; } return r; }
}
