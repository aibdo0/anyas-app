package com.anyas.app;

import java.util.Calendar;
import java.util.TimeZone;

// يوم الجمعة تُسمّى صلاة الظهر «الجمعة» في العناوين: يُحسب اليوم من وقت التنبيه نفسه بتوقيت الجهاز (أو المنطقة الممررة).
final class PrayerLabel {
    private PrayerLabel() {}

    static boolean isFriday(long millis, TimeZone zone) {
        Calendar c = Calendar.getInstance(zone == null ? TimeZone.getDefault() : zone);
        c.setTimeInMillis(millis);
        return c.get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY;
    }

    static boolean isDhuhrId(String id) {
        return "prayer_Dhuhr".equals(id) || "prayerlog_Dhuhr".equals(id) || "adhan_Dhuhr".equals(id);
    }

    static String title(String id, String title, long whenMillis, TimeZone zone) {
        if (title == null || !isDhuhrId(id) || !title.endsWith("الظهر")) return title;
        if (!isFriday(whenMillis, zone)) return title;
        return title.substring(0, title.length() - "الظهر".length()) + "الجمعة";
    }
}
