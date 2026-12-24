package android.speech.tts;

import android.content.Context;
import android.os.Bundle;

/** Голос дає браузер (pc.js). */
public class TextToSpeech { public static final int SUCCESS = 0, QUEUE_FLUSH = 0; public interface OnInitListener { void onInit(int s); } public TextToSpeech(Context c, OnInitListener l) {} public int setLanguage(java.util.Locale l) { return 0; } public int speak(CharSequence s, int q, Bundle b, String id) { return 0; } }
