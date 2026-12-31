// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import android.net.Uri;

/** На ПК файл віддає сама програма: Host.open(). */
public class ShareProvider { static Uri uriFor(String n) { return Uri.parse("content://ua.ham.repeaters.share/" + Uri.encode(n)); } }
