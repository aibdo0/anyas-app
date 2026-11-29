package com.anyas.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONObject;
import java.util.Calendar;

public class PrayerWidgetProvider extends AppWidgetProvider {
    static final String ACTION_UPDATE = "com.anyas.app.UPDATE_WIDGET";
    private static final String[] KEYS = {"Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"};
    private static final String[] NAMES = {"الفجر", "الشروق", "الظهر", "العصر", "المغرب", "العشاء"};

    private static final int[] CELL = {R.id.widgetCellFajr, R.id.widgetCellDhuhr, R.id.widgetCellAsr, R.id.widgetCellMaghrib, R.id.widgetCellIsha};
    private static final int[] CELL_NAME = {R.id.widgetCellNameFajr, R.id.widgetCellNameDhuhr, R.id.widgetCellNameAsr, R.id.widgetCellNameMaghrib, R.id.widgetCellNameIsha};
    private static final int[] CELL_TIME = {R.id.widgetCellTimeFajr, R.id.widgetCellTimeDhuhr, R.id.widgetCellTimeAsr, R.id.widgetCellTimeMaghrib, R.id.widgetCellTimeIsha};

    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) update(context, manager, id);
    }

    @Override public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, android.os.Bundle options) { update(context, manager, id); }

    @Override public void onEnabled(Context context) { updateAll(context); }

    @Override public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        String action = intent.getAction();
        if (AppWidgetManager.ACTION_APPWIDGET_UPDATE.equals(action) || ACTION_UPDATE.equals(action)) updateAll(context);
    }

    static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName component = new ComponentName(context, PrayerWidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(component);
        for (int id : ids) update(context, manager, id);
    }

    /** manager == null builds the views only (used by the render test). */
    static RemoteViews update(Context context, AppWidgetManager manager, int id) {
        int height = -1;
        try { if (manager != null) height = manager.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, -1); } catch (Exception ignored) { }
        return update(context, manager, id, height);
    }

    /** heightDp below 170 (or unknown below it) uses the compact layout; -1 means the full layout. */
    static RemoteViews update(Context context, AppWidgetManager manager, int id, int heightDp) {
        boolean compact = heightDp > 0 && heightDp < 170;
        RemoteViews views = new RemoteViews(context.getPackageName(), compact ? R.layout.widget_prayer_compact : R.layout.widget_prayer);
        SharedPreferences prefs = context.getSharedPreferences(ReminderScheduler.PREFS, Context.MODE_PRIVATE);
        String raw = prefs.getString("settings", "{}");
        String city = "مدينتك";
        long[] when = new long[KEYS.length];
        String[] text = new String[KEYS.length];
        boolean haveTimes = false;
        try {
            JSONObject root = new JSONObject(raw);
            city = root.optString("city", city);
            JSONObject prayers = root.optJSONObject("prayers");
            for (int i = 0; i < KEYS.length; i++) {
                String value = prayers == null ? "" : prayers.optString(KEYS[i], "");
                int minutes = parseMinutes(value);
                if (minutes < 0) { when[i] = -1; text[i] = "--:--"; continue; }
                Calendar c = Calendar.getInstance();
                c.set(Calendar.HOUR_OF_DAY, minutes / 60);
                c.set(Calendar.MINUTE, minutes % 60);
                c.set(Calendar.SECOND, 0);
                c.set(Calendar.MILLISECOND, 0);
                when[i] = c.getTimeInMillis();
                text[i] = value.substring(0, 5);
                haveTimes = true;
            }
        } catch (Exception ignored) { }

        long now = System.currentTimeMillis();
        int next = -1;
        long nextAt = 0;
        String nextName = "افتح أنياس للإعداد";
        String nextText = "--:--";
        if (haveTimes) {
            for (int i = 0; i < KEYS.length; i++) {
                if (when[i] > now && (next < 0 || when[i] < nextAt)) { next = i; nextAt = when[i]; }
            }
            if (next >= 0) {
                nextName = NAMES[next];
                nextText = text[next];
            } else if (when[0] > 0) {
                nextAt = when[0] + 24L * 60L * 60L * 1000L;
                nextName = "الفجر غدًا";
                nextText = text[0];
            }
        }

        views.setTextViewText(R.id.widgetCity, city);
        views.setTextViewText(R.id.widgetPrayerName, nextName);
        views.setTextViewText(R.id.widgetPrayerTime, formatDigits(nextText));
        boolean countdown = haveTimes && nextAt > now && Build.VERSION.SDK_INT >= 24;
        views.setViewVisibility(R.id.widgetCountdownBox, countdown ? View.VISIBLE : View.GONE);
        if (countdown) {
            views.setChronometerCountDown(R.id.widgetCountdown, true);
            views.setChronometer(R.id.widgetCountdown, SystemClock.elapsedRealtime() + (nextAt - now), null, true);
        }
        for (int i = 0; i < 5; i++) {
            int k = i < 1 ? 0 : i + 1; // Fajr, Dhuhr, Asr, Maghrib, Isha (Sunrise is not a cell)
            views.setTextViewText(CELL_NAME[i], NAMES[k]);
            views.setTextViewText(CELL_TIME[i], formatDigits(text[k] == null ? "--:--" : text[k]));
            boolean isNext = k == next || (next < 0 && k == 0 && haveTimes);
            if (next == 1) isNext = false;
            views.setInt(CELL[i], "setBackgroundResource", isNext ? R.drawable.widget_chip_next : R.drawable.widget_chip);
            views.setTextColor(CELL_NAME[i], isNext ? 0xFF2A1D0C : 0xFFB9A67F);
            views.setTextColor(CELL_TIME[i], isNext ? 0xFF1B140D : 0xFFF1E6D3);
        }
        Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP).putExtra("anyas_page", "home");
        PendingIntent pending = PendingIntent.getActivity(context, 7000, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widgetRoot, pending);
        if (manager == null) return views;
        manager.updateAppWidget(id, views);
        if (haveTimes && nextAt > now) scheduleRefresh(context, Math.min(nextAt + 1500L, now + 15L * 60L * 1000L));
        return views;
    }

    private static void scheduleRefresh(Context context, long at) {
        try {
            AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (alarms == null) return;
            Intent refresh = new Intent(context, PrayerWidgetProvider.class).setAction(ACTION_UPDATE);
            PendingIntent pi = PendingIntent.getBroadcast(context, 7100, refresh, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            if (Build.VERSION.SDK_INT >= 23) alarms.setAndAllowWhileIdle(AlarmManager.RTC, at, pi);
            else alarms.set(AlarmManager.RTC, at, pi);
        } catch (Exception ignored) { }
    }

    private static int parseMinutes(String value) {
        try { String[] parts = value.substring(0, 5).split(":"); return Integer.parseInt(parts[0]) * 60 + Integer.parseInt(parts[1]); }
        catch (Exception ignored) { return -1; }
    }

    private static String formatDigits(String value) {
        return value.replace('0', '٠').replace('1', '١').replace('2', '٢').replace('3', '٣').replace('4', '٤').replace('5', '٥').replace('6', '٦').replace('7', '٧').replace('8', '٨').replace('9', '٩');
    }
}
