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
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;

public class PrayerWidgetProvider extends AppWidgetProvider {
    private static final String[] KEYS = {"Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"};
    private static final String[] NAMES = {"الفجر", "الشروق", "الظهر", "العصر", "المغرب", "العشاء"};

    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) update(context, manager, id);
    }

    @Override public void onEnabled(Context context) { updateAll(context); }
    @Override public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (AppWidgetManager.ACTION_APPWIDGET_UPDATE.equals(intent.getAction()) || "com.anyas.app.UPDATE_WIDGET".equals(intent.getAction())) updateAll(context);
    }

    static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName component = new ComponentName(context, PrayerWidgetProvider.class);
        for (int id : manager.getAppWidgetIds(component)) update(context, manager, id);
    }

    private static void update(Context context, AppWidgetManager manager, int id) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_prayer);
        SharedPreferences prefs = context.getSharedPreferences(ReminderScheduler.PREFS, Context.MODE_PRIVATE);
        String raw = prefs.getString("settings", "{}");
        String city = "";
        String prayerName = "افتح أنياس";
        String prayerTime = "--:--";
        String label = "الصلاة القادمة";
        long targetMillis = -1;
        int progress = 0;
        try {
            JSONObject root = new JSONObject(raw);
            city = root.optString("city", "");
            JSONObject prayers = root.optJSONObject("prayers");
            long now = System.currentTimeMillis();
            // أوقات محفوظة منذ أكثر من ثلاثة أيام لا تُعرض كأنها اليوم (نفس قاعدة الأذان).
            long syncedAt = root.optLong("prayersSyncedAt", 0L);
            if (prayers != null && syncedAt > 0L && now - syncedAt > 3L * 24L * 60L * 60L * 1000L) {
                prayers = null;
                prayerName = "افتح أنياس لتحديث المواقيت";
            }
            Calendar midnight = Calendar.getInstance();
            midnight.set(Calendar.HOUR_OF_DAY, 0); midnight.set(Calendar.MINUTE, 0); midnight.set(Calendar.SECOND, 0); midnight.set(Calendar.MILLISECOND, 0);
            long day0 = midnight.getTimeInMillis();
            long dayMs = 24L * 60 * 60 * 1000;
            int next = -1;
            long nextAt = Long.MAX_VALUE;
            long prevAt = -1;
            for (int i = 0; i < KEYS.length; i++) {
                int m = prayers == null ? -1 : parseMinutes(prayers.optString(KEYS[i], ""));
                if (m < 0) continue;
                long at = day0 + m * 60000L;
                if (at > now && at < nextAt) { nextAt = at; next = i; }
                if (at <= now && at > prevAt) prevAt = at;
            }
            if (next >= 0) {
                targetMillis = nextAt;
                prayerTime = prayers.optString(KEYS[next], "").substring(0, 5);
            } else {
                int fajr = prayers == null ? -1 : parseMinutes(prayers.optString("Fajr", ""));
                if (fajr >= 0) {
                    next = 0;
                    targetMillis = day0 + dayMs + fajr * 60000L;
                    prayerTime = prayers.optString("Fajr", "").substring(0, 5);
                    label = "الصلاة القادمة، غدًا";
                }
            }
            if (next >= 0) {
                prayerName = NAMES[next];
                if ("Dhuhr".equals(KEYS[next]) && PrayerLabel.isFriday(targetMillis, null)) prayerName = "الجمعة";
                if (prevAt < 0) {
                    int isha = parseMinutes(prayers.optString("Isha", ""));
                    prevAt = isha >= 0 ? day0 - dayMs + isha * 60000L : targetMillis - 6 * 3600000L;
                }
                long span = targetMillis - prevAt;
                if (span > 0) progress = (int) Math.max(0, Math.min(1000, (now - prevAt) * 1000 / span));
            }
        } catch (Exception ignored) { targetMillis = -1; }
        views.setTextViewText(R.id.widgetCity, city);
        views.setTextViewText(R.id.widgetLabel, label);
        views.setTextViewText(R.id.widgetPrayerName, prayerName);
        views.setTextViewText(R.id.widgetPrayerTime, formatDigits(prayerTime));
        views.setProgressBar(R.id.widgetProgress, 1000, progress, false);
        if (targetMillis > 0) {
            long left = targetMillis - System.currentTimeMillis();
            if (Build.VERSION.SDK_INT >= 24) {
                views.setViewVisibility(R.id.widgetCountdown, View.VISIBLE);
                views.setViewVisibility(R.id.widgetCountdownText, View.GONE);
                views.setChronometerCountDown(R.id.widgetCountdown, true);
                views.setChronometer(R.id.widgetCountdown, SystemClock.elapsedRealtime() + left, null, true);
            } else {
                long mins = Math.max(0, left / 60000);
                views.setViewVisibility(R.id.widgetCountdown, View.GONE);
                views.setViewVisibility(R.id.widgetCountdownText, View.VISIBLE);
                views.setTextViewText(R.id.widgetCountdownText, formatDigits((mins / 60) + ":" + (mins % 60 < 10 ? "0" : "") + (mins % 60)));
            }
            views.setViewVisibility(R.id.widgetAfter, View.VISIBLE);
            scheduleRefresh(context, targetMillis + 2000);
        } else {
            views.setViewVisibility(R.id.widgetCountdown, View.GONE);
            views.setViewVisibility(R.id.widgetCountdownText, View.GONE);
            views.setViewVisibility(R.id.widgetAfter, View.GONE);
        }
        Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pending = PendingIntent.getActivity(context, 7000 + id, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widgetRoot, pending);
        manager.updateAppWidget(id, views);
    }

    // تحديث غير دقيق عند حلول الصلاة التالية: لا يحتاج إذن المنبّه الدقيق.
    private static void scheduleRefresh(Context context, long atMillis) {
        try {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            Intent i = new Intent(context, PrayerWidgetProvider.class).setAction("com.anyas.app.UPDATE_WIDGET");
            PendingIntent pi = PendingIntent.getBroadcast(context, 7900, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            am.set(AlarmManager.RTC, atMillis, pi);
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
