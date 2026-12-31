// © 2026 PavelRadar. GPL-3.0-or-later, умови в AUTHORS.md
package ua.ham.repeaters;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Написи для вікон запитань: система підставляє «Подтвердите действие на file://» і свої кнопки мовою телефона. */
final class Ask {
  private static final Pattern VERB = Pattern.compile("(?:^|[\\s.!?«(])(Видалити|Стерти|Прибрати|Очистити|Продовжити|Почати|Записати|Перевести|Повернути|Підключити|Шукати|Відкрити|Надіслати|Перейти|Закрити|Замінити|Зберегти|Завантажити|Оновити|Вимкнути|Увімкнути|Забути)(?=[\\s?,:])[^?.!\\n]*\\?");
  /** [так, ні]: на кнопці стоїть сама дія з останнього запитання. */
  static String[] buttons(String m) { String v = null; Matcher x = VERB.matcher(m); while (x.find()) v = x.group(1); return v == null ? new String[]{"Так", "Ні"} : new String[]{v, v.equals("Шукати") || v.equals("Перевести") || v.equals("Повернути") || v.equals("Підключити") ? "Ні, не треба" : "Скасувати"}; }

  static void show(android.app.Activity a, String m, boolean alert, String input, java.util.function.Consumer<String> ok, Runnable no) {
    final boolean[] done = {false}; String[] b = input != null ? new String[]{"Готово", "Скасувати"} : buttons(m);
    try {
      android.app.AlertDialog.Builder d = new android.app.AlertDialog.Builder(a).setTitle("Репітери").setMessage(m);
      final android.widget.EditText e = input == null ? null : new android.widget.EditText(a); if (e != null) { e.setText(input); e.setSelectAllOnFocus(true); d.setView(e); }
      d.setPositiveButton(alert ? "Зрозуміло" : b[0], (x, w) -> { if (!done[0]) { done[0] = true; ok.accept(e == null ? "" : e.getText().toString()); } });
      if (!alert) d.setNegativeButton(b[1], (x, w) -> { if (!done[0]) { done[0] = true; no.run(); } });
      d.setOnDismissListener(x -> { if (!done[0]) { done[0] = true; if (alert) ok.accept(""); else no.run(); } }); d.show();
    } catch (Exception e) { if (!done[0]) { done[0] = true; if (alert) ok.accept(""); else no.run(); } } // вікно вже закрито: сторінка не має чекати вічно
  }
}
