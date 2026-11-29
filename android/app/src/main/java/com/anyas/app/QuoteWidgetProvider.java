package com.anyas.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.os.Build;
import android.os.Bundle;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.Calendar;
import java.util.Locale;

/** Base for the transparent verse / hadith / dua home-screen widgets. Content comes from the app's own data, synced by the web side. */
public abstract class QuoteWidgetProvider extends AppWidgetProvider {
    static final String ACTION_UPDATE = "com.anyas.app.UPDATE_QUOTE_WIDGET";

    /** "ayah", "hadith" or "dua": key inside widgetContent. */
    abstract String kind();

    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) update(context, manager, id);
    }

    @Override public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        update(context, manager, id);
    }

    @Override public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (ACTION_UPDATE.equals(intent.getAction())) updateAllOf(context, getClass());
    }

    static void updateAllOf(Context context, Class<?> cls) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        for (int id : manager.getAppWidgetIds(new ComponentName(context, cls))) {
            Class<?> c = cls;
            try { ((QuoteWidgetProvider) c.getDeclaredConstructor().newInstance()).update(context, manager, id); } catch (Exception ignored) { }
        }
    }

    static void updateAll(Context context) {
        updateAllOf(context, AyahWidgetProvider.class);
        updateAllOf(context, HadithWidgetProvider.class);
        updateAllOf(context, DuaWidgetProvider.class);
    }

    private void update(Context context, AppWidgetManager manager, int id) {
        Bundle options = manager.getAppWidgetOptions(id);
        int wDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250);
        int hDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 120);
        RemoteViews views = build(context, wDp, hDp);
        manager.updateAppWidget(id, views);
        scheduleMidnight(context, getClass(), 7200 + (kind().hashCode() & 0xff));
    }

    /** Builds the views for a widget of the given size (also used by the render test). */
    RemoteViews build(Context context, int wDp, int hDp) {
        String text = null;
        String reference = "";
        try {
            JSONObject root = new JSONObject(context.getSharedPreferences(ReminderScheduler.PREFS, Context.MODE_PRIVATE).getString("settings", "{}"));
            JSONObject content = root.optJSONObject("widgetContent");
            JSONArray list = content == null ? null : content.optJSONArray(kind());
            String today = todayKey();
            for (int i = 0; list != null && i < list.length(); i++) {
                JSONObject item = list.getJSONObject(i);
                if (today.equals(item.optString("d"))) { text = item.optString("t", null); reference = item.optString("r", ""); break; }
            }
        } catch (Exception ignored) { }

        Bitmap bitmap = null;
        if (text != null && !text.trim().isEmpty()) {
            String shown = text.trim();
            String refShown = reference;
            if ("ayah".equals(kind())) {
                shown = "\uFD3F " + shown + " \uFD3E";
                refShown = reference + " \u00B7 Tanzil";
            }
            bitmap = QuoteRenderer.render(context, shown, refShown, wDp, hDp);
        }
        if (bitmap == null) {
            String msg = text == null ? "افتح أنياس لتحديث المحتوى" : "اضغط لقراءته كاملًا في أنياس";
            bitmap = QuoteRenderer.message(context, msg, wDp, hDp);
        }
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_quote);
        views.setImageViewBitmap(R.id.quoteImage, bitmap);
        Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP).putExtra("anyas_page", "home");
        int code = 7200 + (kind().hashCode() & 0xff);
        views.setOnClickPendingIntent(R.id.quoteRoot, PendingIntent.getActivity(context, code, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        return views;
    }

    static String todayKey() {
        Calendar c = Calendar.getInstance();
        return String.format(Locale.US, "%04d-%02d-%02d", c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
    }

    private static void scheduleMidnight(Context context, Class<?> cls, int code) {
        try {
            AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (alarms == null) return;
            Calendar c = Calendar.getInstance();
            c.add(Calendar.DAY_OF_MONTH, 1);
            c.set(Calendar.HOUR_OF_DAY, 0);
            c.set(Calendar.MINUTE, 0);
            c.set(Calendar.SECOND, 30);
            c.set(Calendar.MILLISECOND, 0);
            Intent refresh = new Intent(context, cls).setAction(ACTION_UPDATE);
            PendingIntent pi = PendingIntent.getBroadcast(context, code + 100, refresh, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            if (Build.VERSION.SDK_INT >= 23) alarms.setAndAllowWhileIdle(AlarmManager.RTC, c.getTimeInMillis(), pi);
            else alarms.set(AlarmManager.RTC, c.getTimeInMillis(), pi);
        } catch (Exception ignored) { }
    }
}
