// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

/** Віджет: годинник UTC, найближчий репітер, наступний проліт МКС (дані оновлює застосунок). */
public class RepeaterWidget extends AppWidgetProvider {
  @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { update(c, m, ids); }

  static void updateAll(Context c) {
    AppWidgetManager m = AppWidgetManager.getInstance(c);
    update(c, m, m.getAppWidgetIds(new ComponentName(c, RepeaterWidget.class)));
  }

  static void update(Context c, AppWidgetManager m, int[] ids) {
    SharedPreferences p = c.getSharedPreferences("widget", 0);
    for (int id : ids) {
      RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
      v.setTextViewText(R.id.w_title, p.getString("t", "Репітери"));
      v.setTextViewText(R.id.w_a, p.getString("a", "Відкрийте застосунок"));
      v.setTextViewText(R.id.w_b, p.getString("b", ""));
      v.setTextViewText(R.id.w_c, p.getString("c", ""));
      String d = p.getString("d", ""); v.setTextViewText(R.id.w_d, d); v.setViewVisibility(R.id.w_d, d.isEmpty() ? android.view.View.GONE : android.view.View.VISIBLE);
      Intent i = new Intent(c, MainActivity.class);
      v.setOnClickPendingIntent(R.id.w_root, PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_IMMUTABLE));
      m.updateAppWidget(id, v);
    }
  }
}
