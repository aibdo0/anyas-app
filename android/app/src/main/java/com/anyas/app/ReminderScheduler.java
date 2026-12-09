package com.anyas.app;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Locale;

final class ReminderScheduler {
    static final String PREFS = "anyas_reminders";
    private static final int DAILY = 0;
    private static final int SATURDAY = Calendar.SATURDAY;

    static void scheduleSaved(Context context) {
        try {
            String raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("settings", "{}");
            JSONObject data = new JSONObject(raw);
            JSONObject enabled = data.optJSONObject("enabled");
            JSONObject prayers = data.optJSONObject("prayers");
            JSONObject schedules = data.optJSONObject("schedules");
            // جدول التذكيرات المرتبطة بالصلاة: أوقاتها الحقيقية لثلاثين يومًا كما حسبها التطبيق.
            JSONObject reminderTimes = data.optJSONObject("reminderTimes");
            boolean sound = data.optBoolean("sound", true);
            float masterVolume = (float) Math.max(0d, Math.min(100d, data.optDouble("volume", 100d))) / 100f;
            String morningVoice = data.optString("morningVoice", "mishary");
            String eveningVoice = data.optString("eveningVoice", "mishary");
            String ayatVoice = data.optString("ayatVoice", "mishary");
            AlarmManager alarm = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            List<Reminder> reminders = new ArrayList<>();

            addCustomizableDaily(reminders, enabled, schedules, "notifyWardAwakening", "أذكار الاستيقاظ", "04:30", "03:00", "11:59", "adhkar-wakeup-mishary-alafasy.mp3");
            addCustomizableDaily(reminders, enabled, schedules, "notifyWardMorning", "أذكار الصباح", "05:30", "04:00", "11:59", "ahmed".equals(morningVoice) ? "adhkar-morning-ahmed-al-nafis.mp3" : "adhkar-morning-mishary-alafasy.mp3");
            addDaily(reminders, enabled, "notifyWardGeneral", "أذكار اليوم", "12:00", "adhkar-general-shatri-1846.mp3");
            addCustomizableDaily(reminders, enabled, schedules, "notifyWardEvening", "أذكار المساء", "15:30", "12:00", "23:59", "ahmed".equals(eveningVoice) ? "adhkar-evening-ahmed-al-nafis.mp3" : "adhkar-evening-mishary-alafasy.mp3");
            addCustomizableDaily(reminders, enabled, schedules, "notifyWardSleep", "أذكار النوم", "20:00", "18:00", "23:59", "adhkar-sleep-mishary-alafasy.mp3");
            addDaily(reminders, enabled, "notifyWardSahar", "استغفار السحر", "02:00", "sahar-istighfar-shatri-317.mp3");
            addDaily(reminders, enabled, "notifyHadith", "حديث اليوم", "12:30", "hadith-reminder.mp3");
            addDailyAyah(context, reminders, enabled, data);
            addKhatmaWird(reminders, enabled, data);
            addDaily(reminders, enabled, "notifyBaqiyat", "الباقيات الصالحات", "14:00", "baqiyat-as-salihat-reminder.mp3");
            addDaily(reminders, enabled, "notifySalawat_1", "الصلاة على النبي ﷺ", "10:00", "salawat-reminder-1.mp3");
            addDaily(reminders, enabled, "notifySalawat_2", "الصلاة على النبي ﷺ", "17:00", "salawat-reminder-2.mp3");
            String maghrib = time(prayers, "Maghrib");
            if (enabled(enabled, "notifyAyatKursi")) {
                JSONObject ayatSchedule = schedules == null ? null : schedules.optJSONObject("notifyAyatKursi");
                String ayatMode = ayatSchedule == null ? "beforeMaghrib" : ayatSchedule.optString("mode", "beforeMaghrib");
                String ayatTime = "custom".equals(ayatMode) && ayatSchedule != null
                        ? normalizeClockTime(ayatSchedule.optString("time", "18:00"))
                        : null;
                if (ayatTime == null && maghrib != null) ayatTime = minusMinutes(maghrib, 30);
                if (ayatTime != null) addDaily(reminders, "notifyAyatKursi", "آية الكرسي", ayatTime, ayatSound(ayatVoice));
            }

            String sunrise = time(prayers, "Sunrise");
            if (enabled(enabled, "notifySunrise") && sunrise != null) addDaily(reminders, "notifySunrise", "الشروق", sunrise, "sunrise-birds.mp3");
            if (enabled(enabled, "notifyDuha") && sunrise != null) addDaily(reminders, "notifyDuha", "صلاة الضحى", plusMinutes(sunrise, 30), "duha-prayer-reminder.mp3");
            if (enabled(enabled, "beforeFajrReminder")) {
                String fajr = time(prayers, "Fajr");
                if (fajr != null) addDaily(reminders, "beforeFajrReminder", "تنبيه قبل الفجر", minusMinutes(fajr, 30), "before-fajr-30min.mp3");
            }
            if (enabled(enabled, "notifyPrayerSoon") && prayers != null) {
                String[][] prayerNames = {{"Fajr", "الفجر", "before-prayer-fajr.mp3"}, {"Dhuhr", "الظهر", "before-prayer-dhuhr.mp3"}, {"Asr", "العصر", "before-prayer-asr.mp3"}, {"Maghrib", "المغرب", "before-prayer-maghrib.mp3"}, {"Isha", "العشاء", "before-prayer-isha.mp3"}};
                for (String[] prayer : prayerNames) {
                    String prayerTime = time(prayers, prayer[0]);
                    if (prayerTime != null) addDaily(reminders, "prayer_" + prayer[0], "اقترب موعد صلاة " + prayer[1], minusMinutes(prayerTime, 15), prayer[2]);
                }
            }

            if (enabled(enabled, "notifyPrayerLog") && prayers != null) {
                // بعد انتهاء وقت كل صلاة بعشر دقائق قبل التالية؛ العشاء بعد ساعة من دخول وقتها. الصياغة محايدة: لا نعرف هل صُلّيت.
                String[][] logTimes = {{"Fajr", "Sunrise", "الفجر", "prayer-log-fajr.mp3"}, {"Dhuhr", "Asr", "الظهر", "prayer-log-dhuhr.mp3"}, {"Asr", "Maghrib", "العصر", "prayer-log-asr.mp3"}, {"Maghrib", "Isha", "المغرب", "prayer-log-maghrib.mp3"}};
                for (String[] p : logTimes) {
                    String end = time(prayers, p[1]);
                    if (end != null) addDaily(reminders, "prayerlog_" + p[0], "تسجيل صلاة " + p[2], minusMinutes(end, 10), p[3]);
                }
                String isha = time(prayers, "Isha");
                if (isha != null) addDaily(reminders, "prayerlog_Isha", "تسجيل صلاة العشاء", plusMinutes(isha, 60), "prayer-log-isha.mp3");
            }

            addWeekly(reminders, enabled, "notifyFastingThursday1", "صيام الخميس", "fasting-thursday-reminder-1.mp3", Calendar.WEDNESDAY, "20:00");
            addWeekly(reminders, enabled, "notifyFastingThursday2", "صيام الخميس", "fasting-thursday-reminder-2.mp3", Calendar.WEDNESDAY, maghrib != null ? plusMinutes(maghrib, 30) : "20:00");
            addWeekly(reminders, enabled, "notifyFastingMonday", "صيام الاثنين", "fasting-monday-reminder.mp3", Calendar.SUNDAY, "20:00");
            addWeekly(reminders, enabled, "notifyFastingFisabilillah", "صيام في سبيل الله", "fasting-fisabilillah-reminder.mp3", SATURDAY, "20:00");

            if (enabled(enabled, "notifyFridayKahf") && prayers != null) {
                String fajr = time(prayers, "Fajr");
                if (fajr != null) addWeekly(reminders, "notifyFridayKahf", "سورة الكهف", fajr, "friday-kahf-reminder.mp3", Calendar.FRIDAY);
            }
            if (enabled(enabled, "notifyFridayPrayer") && prayers != null) {
                String dhuhr = time(prayers, "Dhuhr");
                if (dhuhr != null) addWeekly(reminders, "notifyFridayPrayer", "صلاة الجمعة", minusMinutes(dhuhr, 45), "friday-prayer-reminder.mp3", Calendar.FRIDAY);
            }
            if (enabled(enabled, "notifyFridayHour") && prayers != null) {
                String asr = time(prayers, "Asr");
                if (asr != null) addWeekly(reminders, "notifyFridayHour", "ساعة الإجابة", asr, "friday-hour-shatri-186.mp3", Calendar.FRIDAY);
            }
            if (enabled(enabled, "notifyFridaySalawat") && prayers != null) {
                if (maghrib != null) addWeekly(reminders, "notifyFridaySalawat", "الصلاة على النبي ﷺ", maghrib, "friday-salawat-reminder.mp3", Calendar.THURSDAY);
            }

            if (enabled(enabled, "notifyLastThird") && prayers != null) {
                String target = lastThirdStart(time(prayers, "Maghrib"), time(prayers, "Fajr"));
                if (target != null) addDaily(reminders, "notifyLastThird", "الثلث الأخير من الليل", target, "qiyam-al-layl-reminder.mp3");
            }
            // الإلغاء بعد نجاح بناء القائمة كاملةً: أي خطأ في البناء لا يترك المستخدم بلا تذكيرات.
            cancelKnown(context, alarm);
            for (Reminder reminder : reminders) scheduleOne(context, alarm, reminder, sound, masterVolume, tableTimes(reminderTimes, reminder.id));
            scheduleAdhans(context, alarm, data, prayers, masterVolume);
            if (enabled(enabled, "notifyRainSunnah")) RainReceiver.schedule(context);
            else RainReceiver.cancel(context);
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove("scheduleError").apply();
        } catch (Exception failure) {
            android.util.Log.e("AnyasReminders", "scheduleSaved failed; existing alarms were kept", failure);
            try { context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("scheduleError", failure.getClass().getSimpleName() + " @ " + System.currentTimeMillis()).apply(); } catch (Exception ignored) { }
        }
    }

    // الأذان التلقائي: منبّه في وقت كل صلاة بتاريخه (من جدول أيام قادمة يرسله التطبيق)، وليس وقتًا يتكرر يوميًا.
    // إذا لم يصل جدول الأيام (بلا إنترنت) نستخدم أوقات اليوم المحفوظة ما دامت حديثة (3 أيام)، وبعدها لا نكرر أوقاتًا قديمة.
    private static void scheduleAdhans(Context context, AlarmManager alarm, JSONObject data, JSONObject prayers, float masterVolume) {
        if (!data.optBoolean("autoAdhan", false)) return;
        boolean adhanSound = data.optBoolean("adhanSound", true);
        String normal = adhanFile(data.optString("normalMuezzin", "default"), false);
        String fajr = adhanFile(data.optString("fajrMuezzin", "default"), true);
        JSONObject days = data.optJSONObject("adhanTimes");
        long now = System.currentTimeMillis();
        long syncedAt = data.optLong("prayersSyncedAt", 0L);
        boolean freshFallback = syncedAt > 0L && now - syncedAt <= 3L * 24L * 60L * 60L * 1000L;
        String[][] names = {{"Fajr", "الفجر"}, {"Dhuhr", "الظهر"}, {"Asr", "العصر"}, {"Maghrib", "المغرب"}, {"Isha", "العشاء"}};
        boolean scheduledAny = false;
        for (String[] n : names) {
            long target = -1L;
            String clock = null;
            JSONArray list = days == null ? null : days.optJSONArray(n[0]);
            if (list != null) {
                for (int i = 0; i < list.length(); i++) {
                    long t = list.optLong(i, 0L);
                    if (t > now) { target = t; break; }
                }
            } else if (freshFallback && prayers != null) {
                clock = time(prayers, n[0]);
                if (clock != null) target = nextClockMillis(clock);
            }
            if (target <= 0L) continue;
            if (clock == null) {
                java.util.Calendar at = java.util.Calendar.getInstance();
                at.setTimeInMillis(target);
                clock = String.format(java.util.Locale.US, "%02d:%02d", at.get(java.util.Calendar.HOUR_OF_DAY), at.get(java.util.Calendar.MINUTE));
            }
            Reminder r = new Reminder("adhan_" + n[0], adhanTitle(n[1], clock), clock, "الأذان الآن.", "Fajr".equals(n[0]) ? fajr : normal, DAILY);
            if (scheduleAdhanAlarm(context, alarm, r, target, adhanSound, masterVolume)) scheduledAny = true;
        }
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        boolean exhausted = !scheduledAny && days != null;
        if (exhausted && !prefs.getBoolean("adhanStaleNotified", false)) {
            prefs.edit().putBoolean("adhanStaleNotified", true).apply();
            ReminderReceiver.showNotification(context, "adhan_stale", "تحديث مواقيت الأذان", "انتهت المواقيت المحفوظة. افتح أنياس ليتجدد جدول الأذان.", false);
        } else if (scheduledAny && prefs.getBoolean("adhanStaleNotified", false)) {
            prefs.edit().putBoolean("adhanStaleNotified", false).apply();
        }
    }

    private static long nextClockMillis(String clock) {
        try {
            String[] parts = clock.split(":");
            Calendar target = Calendar.getInstance();
            target.set(Calendar.HOUR_OF_DAY, Integer.parseInt(parts[0]));
            target.set(Calendar.MINUTE, Integer.parseInt(parts[1]));
            target.set(Calendar.SECOND, 0);
            target.set(Calendar.MILLISECOND, 0);
            if (target.getTimeInMillis() <= System.currentTimeMillis()) target.add(Calendar.DAY_OF_YEAR, 1);
            return target.getTimeInMillis();
        } catch (Exception e) {
            return -1L;
        }
    }

    // Android 12+ (API 31): setAlarmClock يحتاج إذن SCHEDULE_EXACT_ALARM؛ إن لم يكن ممنوحًا نستخدم منبّهًا غير دقيق يعمل في وضع Doze (قد يتأخر).
    static boolean canExactAlarms(AlarmManager alarm) {
        return Build.VERSION.SDK_INT < 31 || alarm.canScheduleExactAlarms();
    }

    static String adhanFile(String choice, boolean isFajr) {
        // «custom» يُحلّ عند التشغيل إلى الملف المحفوظ في مساحة التطبيق، وإن غاب يرجع للأذان المدمج.
        if ("custom".equals(choice)) return isFajr ? "custom:fajr" : "custom:normal";
        if (isFajr) return "fajr.mp3";
        if ("ahmedAlNafis".equals(choice)) return "ahmed-al-nafis-normal.mp3";
        if ("ahmedAlNafisOld".equals(choice)) return "ahmed-al-nafis-old-normal.mp3";
        return "adhan.mp3";
    }

    private static boolean scheduleAdhanAlarm(Context context, AlarmManager alarm, Reminder reminder, long targetMillis, boolean sound, float masterVolume) {
        try {
            Intent intent = new Intent(context, ReminderReceiver.class)
                    .putExtra("id", reminder.id)
                    .putExtra("title", PrayerLabel.title(reminder.id, reminder.title, targetMillis, null))
                    .putExtra("body", reminder.body)
                    .putExtra("sound", sound)
                    .putExtra("soundFile", reminder.soundFile == null ? "" : reminder.soundFile)
                    .putExtra("volume", masterVolume)
                    .putExtra("verseSurah", reminder.surah)
                    .putExtra("verseAyah", reminder.ayah)
                    .putExtra("time", reminder.time);
            PendingIntent pending = PendingIntent.getBroadcast(context, requestCode(reminder.id), intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            if (canExactAlarms(alarm)) {
                Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                PendingIntent show = PendingIntent.getActivity(context, requestCode("adhan-show"), open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                alarm.setAlarmClock(new AlarmManager.AlarmClockInfo(targetMillis, show), pending);
            } else {
                alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, targetMillis, pending);
            }
            return true;
        } catch (SecurityException denied) {
            try {
                Intent intent = new Intent(context, ReminderReceiver.class).putExtra("id", reminder.id).putExtra("title", PrayerLabel.title(reminder.id, reminder.title, targetMillis, null)).putExtra("body", reminder.body).putExtra("sound", sound).putExtra("soundFile", reminder.soundFile == null ? "" : reminder.soundFile).putExtra("volume", masterVolume);
                PendingIntent pending = PendingIntent.getBroadcast(context, requestCode(reminder.id), intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, targetMillis, pending);
                return true;
            } catch (Exception ignored) {
                return false;
            }
        } catch (Exception ignored) {
            return false;
        }
    }

    private static void addDaily(List<Reminder> list, JSONObject enabled, String key, String title, String time, String soundFile) {
        if (enabled(enabled, key)) list.add(new Reminder(key, title, time, reminderBody(key, title), soundFile, DAILY));
    }

    private static void addCustomizableDaily(List<Reminder> list, JSONObject enabled, JSONObject schedules, String key, String title, String suggestedTime, String minTime, String maxTime, String soundFile) {
        if (!enabled(enabled, key)) return;
        JSONObject preference = schedules == null ? null : schedules.optJSONObject(key);
        String selectedTime = suggestedTime;
        if (preference != null && "custom".equals(preference.optString("mode", "suggested"))) {
            String customTime = normalizeClockTime(preference.optString("time", suggestedTime));
            if (isWithinClockRange(customTime, minTime, maxTime)) selectedTime = customTime;
        }
        list.add(new Reminder(key, title, selectedTime, reminderBody(key, title), soundFile, DAILY));
    }

    private static void addDaily(List<Reminder> list, String key, String title, String time, String soundFile) {
        list.add(new Reminder(key, title, time, reminderBody(key, title), soundFile, DAILY));
    }

    // ورد الختمة: يُرسَل فقط في يوم له نص جاهز من التطبيق (خطة ختمة نشطة). بلا خطة أو بعد انتهائها لا يُجدوَل شيء.
    private static void addKhatmaWird(List<Reminder> list, JSONObject enabled, JSONObject data) {
        if (!enabled(enabled, "notifyKhatmaWird")) return;
        JSONArray items = data.optJSONArray("khatmaWird");
        if (items == null) return;
        Calendar target = Calendar.getInstance();
        target.set(Calendar.HOUR_OF_DAY, 20);
        target.set(Calendar.MINUTE, 0);
        target.set(Calendar.SECOND, 0);
        target.set(Calendar.MILLISECOND, 0);
        if (target.getTimeInMillis() <= System.currentTimeMillis()) target.add(Calendar.DAY_OF_YEAR, 1);
        String day = String.format(Locale.US, "%04d-%02d-%02d", target.get(Calendar.YEAR), target.get(Calendar.MONTH) + 1, target.get(Calendar.DAY_OF_MONTH));
        for (int i = 0; i < items.length(); i++) {
            JSONObject item = items.optJSONObject(i);
            if (item == null || !day.equals(item.optString("d"))) continue;
            String text = item.optString("t", "").trim();
            if (text.isEmpty()) return;
            list.add(new Reminder("notifyKhatmaWird", "ورد الختمة", "20:00", text, null, DAILY));
            return;
        }
    }

    private static void addWeekly(List<Reminder> list, JSONObject enabled, String key, String title, String soundFile, int weekday, String time) {
        if (enabled(enabled, key)) list.add(new Reminder(key, title, time, reminderBody(key, title), soundFile, weekday));
    }

    private static final String[] AYAH_DAY_SOUNDS = {"ayah-long-01.mp3", "ayah-long-02.mp3", "ayah-long-03.mp3", "ayah-long-04.mp3", "ayah-long-05.mp3", "ayah-long-06.mp3", "ayah-long-07.mp3", "ayah-long-08.mp3", "ayah-long-09.mp3", "ayah-long-10.mp3", "ayah-long-11.mp3", "ayah-long-12.mp3", "ayah-long-13.mp3", "ayah-long-14.mp3", "ayah-long-15.mp3", "ayah-long-16.mp3", "ayah-long-17.mp3", "ayah-long-18.mp3", "ayah-long-19.mp3", "ayah-long-20.mp3", "ayah-long-21.mp3", "ayah-long-22.mp3", "ayah-long-23.mp3", "ayah-long-24.mp3", "ayah-long-25.mp3", "ayah-long-26.mp3", "ayah-long-27.mp3", "ayah-long-28.mp3", "ayah-long-29.mp3", "ayah-long-30.mp3"};

    private static void addDailyAyah(Context context, List<Reminder> list, JSONObject enabled, JSONObject data) {
        if (!enabled(enabled, "notifyDailyAyah")) return;
        String time = normalizeClockTime(data.optString("dailyAyahTime", "08:00"));
        if (time == null) time = "08:00";
        String[] parts = time.split(":");
        Calendar target = Calendar.getInstance();
        target.set(Calendar.HOUR_OF_DAY, Integer.parseInt(parts[0]));
        target.set(Calendar.MINUTE, Integer.parseInt(parts[1]));
        target.set(Calendar.SECOND, 0);
        target.set(Calendar.MILLISECOND, 0);
        if (target.getTimeInMillis() <= System.currentTimeMillis()) target.add(Calendar.DAY_OF_YEAR, 1);
        String day = String.format(Locale.US, "%04d-%02d-%02d", target.get(Calendar.YEAR), target.get(Calendar.MONTH) + 1, target.get(Calendar.DAY_OF_MONTH));
        String body = "افتح أنياس لتقرأ آية اليوم.";
        String ayahSound = null;
        int surah = 0, ayah = 0, global = 0;
        JSONObject reciter = data.optJSONObject("dailyAyahReciter");
        String reciterId = reciter == null ? "" : reciter.optString("id", "");
        JSONArray items = data.optJSONArray("dailyAyahs");
        if (items != null) {
            for (int i = 0; i < items.length(); i++) {
                JSONObject item = items.optJSONObject(i);
                if (item == null || !day.equals(item.optString("d"))) continue;
                String text = item.optString("t", "").trim();
                if (text.isEmpty()) break;
                String wanted = item.optString("s", "");
                for (String known : AYAH_DAY_SOUNDS) if (known.equals(wanted)) ayahSound = known;
                StringBuilder sb = new StringBuilder(text);
                String ref = item.optString("r", "").trim();
                if (!ref.isEmpty()) sb.append("\n").append(ref);
                String tafsir = item.optString("f", "").trim();
                if (!tafsir.isEmpty()) sb.append("\n\nالتفسير الميسر: ").append(tafsir);
                body = sb.toString();
                surah = item.optInt("u", 0);
                ayah = item.optInt("a", 0);
                global = item.optInt("g", 0);
                break;
            }
        }
        // تلاوة الآية من الملف المنزَّل إن وُجد؛ وإلا يبقى الصوت لصوت النظام بدل إشعار صامت.
        String localSound = DailyAyahAudio.markerFor(context, reciterId, global);
        list.add(new Reminder("notifyDailyAyah", "آية اليوم", time, body, localSound.isEmpty() ? ayahSound : localSound, DAILY, surah, ayah));
    }

    private static void addWeekly(List<Reminder> list, String key, String title, String time, String soundFile, int weekday) {
        list.add(new Reminder(key, title, time, reminderBody(key, title), soundFile, weekday));
    }

    private static String reminderBody(String key, String title) {
        if (key.startsWith("prayerlog_")) return "هل تريد تسجيل صلاتك؟";
        if (key.startsWith("prayer_")) return "تبقّى ١٥ دقيقة على موعد الصلاة.";
        if ("beforeFajrReminder".equals(key)) return "تبقّى ٣٠ دقيقة على الفجر؛ استعد للصلاة.";
        if ("notifyWardSahar".equals(key)) return "ٱلصَّٰبِرِينَ وَٱلصَّٰدِقِينَ وَٱلْقَٰنِتِينَ وَٱلْمُنفِقِينَ وَٱلْمُسْتَغْفِرِينَ بِٱلْأَسْحَارِ\n﴿ سورة آل عمران · آية 17 ﴾";
        if ("notifyWardGeneral".equals(key)) return "ٱلْمَالُ وَٱلْبَنُونَ زِينَةُ ٱلْحَيَوٰةِ ٱلدُّنْيَا وَٱلْبَٰقِيَٰتُ ٱلصَّٰلِحَٰتُ خَيْرٌ عِندَ رَبِّكَ ثَوَابًا وَخَيْرٌ أَمَلًا\n﴿ سورة الكهف · آية 46 ﴾";
        if (key.startsWith("notifyWard")) return "حان وقت وردك؛ خذ دقيقة للذكر وافتح أنياس.";
        if (key.startsWith("notifyFasting")) return "تذكير بصيام الغد؛ استعد للسحور إن رغبت.";
        if ("notifyHadith".equals(key)) return "اقرأ حديث اليوم وخذ منه ما ينفعك.";
        if ("notifyAyatKursi".equals(key)) return "لحظة للذكر وقراءة آية الكرسي.";
        if ("notifySalawat_1".equals(key) || "notifySalawat_2".equals(key) || "notifyFridaySalawat".equals(key)) return "أكثر من الصلاة على النبي ﷺ.";
        if ("notifyBaqiyat".equals(key)) return "جدّد وردك من الباقيات الصالحات.";
        if ("notifyLastThird".equals(key)) return "هذه ساعة مباركة للدعاء والقيام.";
        if ("notifySunrise".equals(key)) return "حان وقت الشروق؛ ابدأ يومك بهدوء.";
        if ("notifyDuha".equals(key)) return "حان وقت صلاة الضحى.";
        if ("notifyRainSunnah".equals(key)) return "عند نزول المطر، ادعُ بما تحب وتذكّر السنة.";
        if ("notifyFridayKahf".equals(key)) return "لا تنس قراءة سورة الكهف اليوم.";
        if ("notifyFridayPrayer".equals(key)) return "اقترب وقت صلاة الجمعة؛ استعد لها.";
        if ("notifyFridayHour".equals(key)) return "وَإِذَا سَأَلَكَ عِبَادِى عَنِّى فَإِنِّى قَرِيبٌ أُجِيبُ دَعْوَةَ ٱلدَّاعِ إِذَا دَعَانِ فَلْيَسْتَجِيبُوا۟ لِى وَلْيُؤْمِنُوا۟ بِى لَعَلَّهُمْ يَرْشُدُونَ\n﴿ سورة البقرة · آية 186 ﴾";
        return "حان وقت " + title + ". افتح أنياس للتفاصيل.";
    }

    static void scheduleOne(Context context, AlarmManager alarm, Reminder reminder, boolean sound, float masterVolume) {
        scheduleOne(context, alarm, reminder, sound, masterVolume, null);
    }

    private static long[] tableTimes(JSONObject table, String id) {
        if (table == null || id == null) return null;
        JSONArray list = table.optJSONArray(id);
        if (list == null || list.length() == 0) return null;
        long[] out = new long[list.length()];
        for (int i = 0; i < list.length(); i++) out[i] = list.optLong(i, 0L);
        return out;
    }

    static void scheduleOne(Context context, AlarmManager alarm, Reminder reminder, boolean sound, float masterVolume, long[] table) {
        try {
            long when = 0L;
            // الجدول الزمني أولًا: أول وقت لم يمر من جدول الثلاثين يومًا. وإن لم يوجد نعود إلى وقت الساعة الثابت.
            if (table != null) {
                long now = System.currentTimeMillis();
                for (long value : table) {
                    if (value > now) { when = value; break; }
                }
            }
            if (when <= 0L) {
                Calendar target = Calendar.getInstance();
                String[] parts = reminder.time.split(":");
                target.set(Calendar.HOUR_OF_DAY, Integer.parseInt(parts[0]));
                target.set(Calendar.MINUTE, Integer.parseInt(parts[1]));
                target.set(Calendar.SECOND, 0);
                target.set(Calendar.MILLISECOND, 0);
                if (reminder.weekday != DAILY) {
                    target.set(Calendar.DAY_OF_WEEK, reminder.weekday);
                    while (target.getTimeInMillis() <= System.currentTimeMillis()) target.add(Calendar.WEEK_OF_YEAR, 1);
                } else if (target.getTimeInMillis() <= System.currentTimeMillis()) {
                    target.add(Calendar.DAY_OF_YEAR, 1);
                }
                when = target.getTimeInMillis();
            }
            Intent intent = new Intent(context, ReminderReceiver.class)
                    .putExtra("id", reminder.id)
                    .putExtra("title", PrayerLabel.title(reminder.id, reminder.title, when, null))
                    .putExtra("body", reminder.body)
                    .putExtra("sound", sound)
                    .putExtra("soundFile", reminder.soundFile == null ? "" : reminder.soundFile)
                    .putExtra("volume", masterVolume)
                    .putExtra("verseSurah", reminder.surah)
                    .putExtra("verseAyah", reminder.ayah)
                    .putExtra("time", reminder.time);
            PendingIntent pending = PendingIntent.getBroadcast(context, requestCode(reminder.id), intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            // بلا إذن «المنبهات والتذكيرات» يصل التذكير متأخرًا في وضع Doze؛ نستخدم المنبّه الدقيق متى كان الإذن ممنوحًا.
            boolean exact = false;
            if (canExactAlarms(alarm)) {
                try {
                    alarm.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pending);
                    exact = true;
                } catch (SecurityException denied) {
                    exact = false;
                }
            }
            if (!exact) alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pending);
        } catch (Exception ignored) {
        }
    }

    static void cancelKnown(Context context, AlarmManager alarm) {
        String[] ids = {"notifyWardAwakening", "notifyWardMorning", "notifyWardGeneral", "notifyWardEvening", "notifyWardSleep", "notifyWardSahar", "notifyHadith", "notifyDailyAyah", "notifyKhatmaWird", "notifyBaqiyat", "notifySalawat_1", "notifySalawat_2", "notifyAyatKursi", "notifySunrise", "notifyDuha", "beforeFajrReminder", "notifyLastThird", "notifyFastingThursday1", "notifyFastingThursday2", "notifyFastingMonday", "notifyFastingFisabilillah", "notifyFridayKahf", "notifyFridayPrayer", "notifyFridayHour", "notifyFridaySalawat", "prayer_Fajr", "prayer_Dhuhr", "prayer_Asr", "prayer_Maghrib", "prayer_Isha", "prayerlog_Fajr", "prayerlog_Dhuhr", "prayerlog_Asr", "prayerlog_Maghrib", "prayerlog_Isha", "adhan_Fajr", "adhan_Dhuhr", "adhan_Asr", "adhan_Maghrib", "adhan_Isha"};
        for (String id : ids) cancel(context, alarm, id);
    }

    static void cancel(Context context, AlarmManager alarm, String id) {
        Intent intent = new Intent(context, ReminderReceiver.class);
        PendingIntent pending = PendingIntent.getBroadcast(context, requestCode(id), intent, PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
        if (pending != null) alarm.cancel(pending);
    }

    static int requestCode(String id) { return id.hashCode() & 0x7fffffff; }
    static boolean enabled(JSONObject enabled, String key) { return enabled != null && enabled.optBoolean(key, false); }
    // شاشة الأذان اختيارية ومغلقة افتراضيًا: تُقرأ من الإعدادات المتزامنة من التطبيق.
    static boolean adhanScreenEnabled(Context context) {
        try {
            return new JSONObject(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("settings", "{}")).optBoolean("showAdhanScreen", false);
        } catch (Exception e) {
            return false;
        }
    }

    static boolean quietHoursActive(Context context) {
        try {
            String raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("settings", "{}");
            JSONObject quiet = new JSONObject(raw).optJSONObject("quietHours");
            if (quiet == null || !quiet.optBoolean("enabled", false)) return false;
            String start = normalizeClockTime(quiet.optString("start", "22:00"));
            String end = normalizeClockTime(quiet.optString("end", "06:00"));
            if (start == null || end == null || start.equals(end)) return false;
            Calendar now = Calendar.getInstance();
            int current = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE);
            int startMinute = Integer.parseInt(start.substring(0, 2)) * 60 + Integer.parseInt(start.substring(3, 5));
            int endMinute = Integer.parseInt(end.substring(0, 2)) * 60 + Integer.parseInt(end.substring(3, 5));
            return startMinute < endMinute ? current >= startMinute && current < endMinute : current >= startMinute || current < endMinute;
        } catch (Exception ignored) { return false; }
    }
    static String time(JSONObject object, String key) { if (object == null) return null; String value = object.optString(key, ""); return value.matches("\\d{1,2}:\\d{2}(:\\d{2})?") ? value.substring(0, 5) : null; }
    /** أرقام عربية-هندية لتوقيت الإشعار. */
    private static String arabicDigits(String value) {
        StringBuilder out = new StringBuilder(value.length());
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            out.append(c >= '0' && c <= '9' ? (char) ('\u0660' + (c - '0')) : c);
        }
        return out.toString();
    }

    /** عنوان إشعار الأذان: اسم الصلاة والوقت في سطر واحد. */
    static String adhanTitle(String name, String clock) {
        String title = "صلاة " + name;
        if (clock != null && clock.matches("\\d{1,2}:\\d{2}")) {
            int hour = Integer.parseInt(clock.substring(0, clock.indexOf(':')));
            String minutes = clock.substring(clock.indexOf(':') + 1);
            int hour12 = hour % 12;
            if (hour12 == 0) hour12 = 12;
            title += " · " + arabicDigits(hour12 + ":" + minutes) + (hour >= 12 ? " م" : " ص");
        }
        return title;
    }

    static String normalizeClockTime(String value) {
        try {
            String[] parts = value.split(":");
            if (parts.length != 2) return null;
            int hours = Integer.parseInt(parts[0]);
            int minutes = Integer.parseInt(parts[1]);
            if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
            return String.format(java.util.Locale.US, "%02d:%02d", hours, minutes);
        } catch (Exception ignored) {
            return null;
        }
    }
    static boolean isWithinClockRange(String value, String minTime, String maxTime) {
        String normalized = normalizeClockTime(value);
        return normalized != null && normalized.compareTo(minTime) >= 0 && normalized.compareTo(maxTime) <= 0;
    }
    static String minusMinutes(String value, int amount) { return shiftMinutes(value, -amount); }
    static String plusMinutes(String value, int amount) { return shiftMinutes(value, amount); }
    static String shiftMinutes(String value, int amount) { try { String[] p = value.split(":"); int total = (Integer.parseInt(p[0]) * 60 + Integer.parseInt(p[1]) + amount + 1440) % 1440; return String.format(java.util.Locale.US, "%02d:%02d", total / 60, total % 60); } catch (Exception e) { return value; } }

    static String lastThirdStart(String maghrib, String fajr) {
        try {
            int start = Integer.parseInt(maghrib.substring(0, 2)) * 60 + Integer.parseInt(maghrib.substring(3, 5));
            int end = Integer.parseInt(fajr.substring(0, 2)) * 60 + Integer.parseInt(fajr.substring(3, 5));
            if (end <= start) end += 1440;
            int target = (int) Math.round(start + (end - start) * (2.0 / 3.0));
            return String.format(java.util.Locale.US, "%02d:%02d", (target / 60) % 24, target % 60);
        } catch (Exception e) { return null; }
    }

    private static String ayatSound(String voice) {
        if ("abdulBasit".equals(voice)) return "ayat-al-kursi-abdul-basit-abdus-samad.mp3";
        if ("minshawi".equals(voice)) return "ayat-al-kursi-muhammad-siddiq-al-minshawi.mp3";
        if ("hussary".equals(voice)) return "ayat-al-kursi-mahmoud-khalil-al-hussary.mp3";
        if ("ahmedAlNafis".equals(voice)) return "ayat-al-kursi-ahmed-al-nafis.mp3";
        return "ayat-al-kursi-mishary-alafasy.mp3";
    }

    static void createChannels(Context context) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;
        NotificationChannel reminders = new NotificationChannel("reminders", "تذكيرات أنياس", NotificationManager.IMPORTANCE_DEFAULT);
        reminders.setDescription("تنبيهات مواقيت الصلاة والأذكار التي اخترتها في أنياس.");
        reminders.setSound(null, null);
        manager.createNotificationChannel(reminders);
        NotificationChannel playback = new NotificationChannel("reminder_playback", "صوت التذكيرات", NotificationManager.IMPORTANCE_LOW);
        playback.setDescription("إشعار مؤقت أثناء تشغيل صوت التذكير.");
        playback.setSound(null, null);
        manager.createNotificationChannel(playback);
        NotificationChannel fallback = new NotificationChannel("reminders_fallback", "تذكيرات أنياس (صوت النظام)", NotificationManager.IMPORTANCE_DEFAULT);
        fallback.setDescription("تُستخدم فقط إذا منع النظام تشغيل صوت التذكير من أنياس.");
        manager.createNotificationChannel(fallback);
        // قناة عالية الأهمية للأذان تُستخدم فقط عند تفعيل «إظهار شاشة الأذان». الصوت يأتي من خدمة التشغيل، لذلك القناة صامتة.
        NotificationChannel adhanScreen = new NotificationChannel("adhan_screen", "شاشة الأذان", NotificationManager.IMPORTANCE_HIGH);
        adhanScreen.setDescription("تُستخدم فقط إذا فعّلت إظهار شاشة الأذان.");
        adhanScreen.setSound(null, null);
        manager.createNotificationChannel(adhanScreen);
    }

    static class Reminder {
        final String id, title, time, body, soundFile;
        final int weekday;
        // سورة/آية التذكير حين تكون له آية محددة (آية اليوم)، ليفتح الإشعار المصحف عليها.
        final int surah, ayah;
        Reminder(String id, String title, String time, String body, String soundFile, int weekday) { this(id, title, time, body, soundFile, weekday, 0, 0); }
        Reminder(String id, String title, String time, String body, String soundFile, int weekday, int surah, int ayah) {
            this.id = id; this.title = title; this.time = time; this.body = body; this.soundFile = soundFile; this.weekday = weekday;
            this.surah = surah; this.ayah = ayah;
        }
    }
}
