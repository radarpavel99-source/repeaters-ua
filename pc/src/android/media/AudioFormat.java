package android.media;

public class AudioFormat { public static final int ENCODING_PCM_16BIT = 2, CHANNEL_OUT_MONO = 4; int r = 48000; public static class Builder { final AudioFormat f = new AudioFormat(); public Builder setSampleRate(int r) { f.r = r; return this; } public Builder setEncoding(int e) { return this; } public Builder setChannelMask(int m) { return this; } public AudioFormat build() { return f; } } }
