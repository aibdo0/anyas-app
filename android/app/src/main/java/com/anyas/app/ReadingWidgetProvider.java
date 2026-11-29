package com.anyas.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

/** "Continue reading" widget. Shows the last Quran page saved by this app install and opens the reader there. */
public class ReadingWidgetProvider extends AppWidgetProvider {
    static final String PREFS = "anyas_reading_widget";

    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) update(context, manager, id);
    }

    static String ar(int n) {
        StringBuilder sb = new StringBuilder();
        for (char ch : String.valueOf(n).toCharArray()) sb.append((char) ('\u0660' + (ch - '0')));
        return sb.toString();
    }

    /** Called from the web side whenever the reader moves to a page. */
    static void save(Context context, int page, String surah) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putInt("page", page).putString("surah", surah == null ? "" : surah).apply();
        updateAll(context);
    }

    static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        for (int id : manager.getAppWidgetIds(new ComponentName(context, ReadingWidgetProvider.class))) update(context, manager, id);
    }

    static void update(Context context, AppWidgetManager manager, int id) {
        manager.updateAppWidget(id, build(context));
    }

    static RemoteViews build(Context context) {
        SharedPreferences p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        int page = p.getInt("page", 0);
        String surah = p.getString("surah", "");
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_reading);
        if (page > 0 && page <= 604 && !surah.isEmpty()) {
            int pct = Math.max(1, Math.round(page * 100f / 604f));
            views.setTextViewText(R.id.readingSurah, "سورة " + surah);
            views.setTextViewText(R.id.readingPage, "صفحة " + ar(page) + " من ٦٠٤ \u00B7 " + ar(pct) + "٪");
            views.setProgressBar(R.id.readingBar, 604, page, false);
        } else {
            views.setTextViewText(R.id.readingSurah, "ابدأ القراءة");
            views.setTextViewText(R.id.readingPage, "اضغط لفتح المصحف");
            views.setProgressBar(R.id.readingBar, 604, 0, false);
        }
        Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP).putExtra("anyas_page", "quran");
        views.setOnClickPendingIntent(R.id.readingRoot, PendingIntent.getActivity(context, 7301, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        return views;
    }
}
