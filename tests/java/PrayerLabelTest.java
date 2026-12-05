package com.anyas.app;
import java.util.TimeZone;
import java.util.Calendar;
public class PrayerLabelTest {
    static int fail = 0;
    static void eq(String n, String a, String b) { if (!a.equals(b)) { fail++; System.out.println("FAIL " + n + ": " + a); } else System.out.println("ok - " + n); }
    public static void main(String[] x) {
        TimeZone cairo = TimeZone.getTimeZone("Africa/Cairo");
        // الجمعة 4 ديسمبر 2026 11:45 بتوقيت القاهرة = 09:45 UTC
        long fri = java.time.ZonedDateTime.of(2026,12,4,11,45,0,0,java.time.ZoneId.of("Africa/Cairo")).toInstant().toEpochMilli();
        long sat = java.time.ZonedDateTime.of(2026,12,5,11,45,0,0,java.time.ZoneId.of("Africa/Cairo")).toInstant().toEpochMilli();
        long thu = java.time.ZonedDateTime.of(2026,12,3,11,45,0,0,java.time.ZoneId.of("Africa/Cairo")).toInstant().toEpochMilli();
        // الجمعة 00:10 بتوقيت القاهرة هي الخميس 22:10 UTC: يجب أن تُحسب جمعة
        long frEarly = java.time.ZonedDateTime.of(2026,12,4,0,10,0,0,java.time.ZoneId.of("Africa/Cairo")).toInstant().toEpochMilli();
        eq("pre-reminder Friday", PrayerLabel.title("prayer_Dhuhr","اقترب موعد صلاة الظهر",fri,cairo),"اقترب موعد صلاة الجمعة");
        eq("adhan Friday", PrayerLabel.title("adhan_Dhuhr","حان وقت صلاة الظهر",fri,cairo),"حان وقت صلاة الجمعة");
        eq("log Friday", PrayerLabel.title("prayerlog_Dhuhr","تسجيل صلاة الظهر",fri,cairo),"تسجيل صلاة الجمعة");
        eq("Saturday stays", PrayerLabel.title("prayer_Dhuhr","اقترب موعد صلاة الظهر",sat,cairo),"اقترب موعد صلاة الظهر");
        eq("Thursday stays", PrayerLabel.title("adhan_Dhuhr","حان وقت صلاة الظهر",thu,cairo),"حان وقت صلاة الظهر");
        eq("Asr Friday stays", PrayerLabel.title("adhan_Asr","حان وقت صلاة العصر",fri,cairo),"حان وقت صلاة العصر");
        eq("Cairo date not UTC date", String.valueOf(PrayerLabel.isFriday(frEarly,cairo)),"true");
        eq("same instant in UTC is Thursday", String.valueOf(PrayerLabel.isFriday(frEarly,TimeZone.getTimeZone("UTC"))),"false");
        System.out.println(fail == 0 ? "prayer-label checks ok" : fail + " failed");
        System.exit(fail);
    }
}
