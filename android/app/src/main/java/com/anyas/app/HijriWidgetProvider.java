package com.anyas.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.os.Build;
import android.os.Bundle;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.util.Calendar;

/**
 * ودجت التاريخ الهجري على الشاشة الرئيسية: هجري كبير، وميلادي أسفله.
 * يُحسب محليًا على الجهاز (أم القرى) بنفس ضبط التاريخ في التطبيق، ويتحدث عند منتصف الليل
 * وعند تغيير التاريخ أو المنطقة الزمنية أو ضبط التاريخ من الإعدادات.
 */
public class HijriWidgetProvider extends AppWidgetProvider {
    static final String ACTION_REFRESH = "com.anyas.app.UPDATE_HIJRI_WIDGET";
    private static final int ALARM_REQUEST = 7711;

    private static final String[] HIJRI_MONTHS = {
        "", "المحرّم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى",
        "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوّال", "ذو القعدة", "ذو الحجة"
    };
    private static final String[] WEEKDAYS = {
        "", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"
    };
    private static final String[] GREGORIAN_MONTHS = {
        "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
        "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
    };

    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) update(context, manager, id);
        scheduleMidnight(context);
    }

    @Override public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle newOptions) {
        // المقاس يتغير بين 4x2 و4x1: نختار التخطيط المناسب لعرض التاريخ بلا قص.
        update(context, manager, id);
    }

    @Override public void onEnabled(Context context) {
        updateAll(context);
        scheduleMidnight(context);
    }

    @Override public void onDisabled(Context context) {
        cancelMidnight(context);
    }

    @Override public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        String action = intent == null ? null : intent.getAction();
        if (action == null) return;
        if (ACTION_REFRESH.equals(action)
                || Intent.ACTION_DATE_CHANGED.equals(action)
                || Intent.ACTION_TIME_CHANGED.equals(action)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(action)
                || Intent.ACTION_BOOT_COMPLETED.equals(action)
                || Intent.ACTION_LOCALE_CHANGED.equals(action)
                || AppWidgetManager.ACTION_APPWIDGET_UPDATE.equals(action)) {
            updateAll(context);
            scheduleMidnight(context);
        }
    }

    static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null) return;
        ComponentName component = new ComponentName(context, HijriWidgetProvider.class);
        for (int id : manager.getAppWidgetIds(component)) update(context, manager, id);
    }

    private static void update(Context context, AppWidgetManager manager, int id) {
        SharedPreferences prefs = context.getSharedPreferences(ReminderScheduler.PREFS, Context.MODE_PRIVATE);
        int adjustment = 0;
        boolean dark = isNightMode(context);
        String pushedDay = "";
        String pushedYear = "";
        String pushedGregorian = "";
        try {
            JSONObject root = new JSONObject(prefs.getString("settings", "{}"));
            adjustment = root.optInt("hijriAdjustment", 0);
            String theme = root.optString("theme", "");
            if ("dark".equals(theme)) dark = true;
            else if ("light".equals(theme)) dark = false;
            // نسخة التطبيق تحسب بالتقويم نفسه دائمًا؛ تُستخدم على أندرويد 6 حيث لا يتوفر تقويم أم القرى في النظام.
            pushedDay = root.optString("hijriDayText", "");
            pushedYear = root.optString("hijriYearText", "");
            pushedGregorian = root.optString("gregorianText", "");
        } catch (Exception ignored) { }

        int minHeight = 0;
        try {
            Bundle options = manager.getAppWidgetOptions(id);
            if (options != null) minHeight = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0);
        } catch (Exception ignored) { }
        boolean compact = minHeight > 0 && minHeight < 110;
        int layout;
        if (compact) layout = dark ? R.layout.widget_hijri_compact_dark : R.layout.widget_hijri_compact;
        else layout = dark ? R.layout.widget_hijri_wide_dark : R.layout.widget_hijri_wide;
        RemoteViews views = new RemoteViews(context.getPackageName(), layout);

        Calendar now = Calendar.getInstance();
        String dayText;
        String yearText;
        String gregorianText;
        if (Build.VERSION.SDK_INT >= 24) {
            int[] hijri = hijriFor(now.getTimeInMillis(), adjustment);
            dayText = formatDigits(String.valueOf(hijri[0])) + " " + HIJRI_MONTHS[hijri[1]];
            yearText = formatDigits(String.valueOf(hijri[2])) + " هـ";
            gregorianText = gregorianText(now);
        } else if (!pushedDay.isEmpty() && !pushedYear.isEmpty()) {
            dayText = pushedDay;
            yearText = pushedYear;
            gregorianText = pushedGregorian.isEmpty() ? gregorianText(now) : pushedGregorian;
        } else {
            int[] hijri = tabularHijri(now.getTimeInMillis());
            dayText = formatDigits(String.valueOf(hijri[0])) + " " + HIJRI_MONTHS[hijri[1]];
            yearText = formatDigits(String.valueOf(hijri[2])) + " هـ";
            gregorianText = gregorianText(now);
        }

        views.setTextViewText(R.id.hijriWidgetDay, dayText);
        views.setTextViewText(R.id.hijriWidgetYear, yearText);
        views.setTextViewText(R.id.hijriWidgetGregorian, gregorianText);

        Intent open = new Intent(context, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pending = PendingIntent.getActivity(context, 7700 + id, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.hijriWidgetRoot, pending);
        manager.updateAppWidget(id, views);
    }

    private static String gregorianText(Calendar now) {
        return WEEKDAYS[now.get(Calendar.DAY_OF_WEEK)] + " "
                + formatDigits(String.valueOf(now.get(Calendar.DAY_OF_MONTH))) + " "
                + GREGORIAN_MONTHS[now.get(Calendar.MONTH)] + " "
                + formatDigits(String.valueOf(now.get(Calendar.YEAR)));
    }

    private static boolean isNightMode(Context context) {
        int mode = context.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        return mode == Configuration.UI_MODE_NIGHT_YES;
    }

    /** التاريخ الهجري: أم القرى على أندرويد 7 وأحدث، وحساب حسابي احتياطي على ما قبله. */
    static int[] hijriFor(long millis, int adjustment) {
        Calendar day = Calendar.getInstance();
        day.setTimeInMillis(millis);
        day.add(Calendar.DAY_OF_MONTH, adjustment);
        if (Build.VERSION.SDK_INT >= 24) {
            try {
                android.icu.util.Calendar islamic = android.icu.util.Calendar.getInstance(
                        new android.icu.util.ULocale("ar_SA@calendar=islamic-umalqura"));
                islamic.setTimeInMillis(day.getTimeInMillis());
                int year = islamic.get(android.icu.util.Calendar.YEAR);
                int month = islamic.get(android.icu.util.Calendar.MONTH) + 1;
                int date = islamic.get(android.icu.util.Calendar.DAY_OF_MONTH);
                if (year > 1000 && month >= 1 && month <= 12 && date >= 1 && date <= 30) {
                    return new int[]{date, month, year};
                }
            } catch (Exception ignored) { }
        }
        return tabularHijri(day.getTimeInMillis());
    }

    /** حساب حسابي (الكويتي) للتوافق مع أندرويد 6 فقط. */
    private static int[] tabularHijri(long millis) {
        long days = Math.floorDiv(millis + 10800000L, 86400000L);
        long julian = days + 2440588L;
        long l = julian - 1948440 + 10632;
        long n = (l - 1) / 10631;
        l = l - 10631 * n + 354;
        long j = ((10985 - l) / 5316) * ((50 * l) / 17719) + (l / 5670) * ((43 * l) / 15238);
        l = l - ((30 - j) / 15) * ((17719 * j) / 50) - (j / 16) * ((15238 * j) / 43) + 29;
        long month = (24 * l) / 709;
        long date = l - (709 * month) / 24;
        long year = 30 * n + j - 30;
        if (month < 1 || month > 12 || date < 1) {
            Calendar fallback = Calendar.getInstance();
            fallback.setTimeInMillis(millis);
            return new int[]{fallback.get(Calendar.DAY_OF_MONTH), 1, 1447};
        }
        return new int[]{(int) date, (int) month, (int) year};
    }

    private static void scheduleMidnight(Context context) {
        try {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            Calendar next = Calendar.getInstance();
            next.add(Calendar.DAY_OF_MONTH, 1);
            next.set(Calendar.HOUR_OF_DAY, 0);
            next.set(Calendar.MINUTE, 1);
            next.set(Calendar.SECOND, 0);
            next.set(Calendar.MILLISECOND, 0);
            Intent intent = new Intent(context, HijriWidgetProvider.class).setAction(ACTION_REFRESH);
            PendingIntent pi = PendingIntent.getBroadcast(context, ALARM_REQUEST, intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            am.set(AlarmManager.RTC, next.getTimeInMillis(), pi);
        } catch (Exception ignored) { }
    }

    private static void cancelMidnight(Context context) {
        try {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            Intent intent = new Intent(context, HijriWidgetProvider.class).setAction(ACTION_REFRESH);
            PendingIntent pi = PendingIntent.getBroadcast(context, ALARM_REQUEST, intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            am.cancel(pi);
        } catch (Exception ignored) { }
    }

    static String formatDigits(String value) {
        StringBuilder out = new StringBuilder(value.length());
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            out.append(c >= '0' && c <= '9' ? (char) ('\u0660' + (c - '0')) : c);
        }
        return out.toString();
    }
}
