package com.anyas.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;

public class ReminderReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        String id = intent.getStringExtra("id");
        if (id == null) return;
        boolean isAdhan = id.startsWith("adhan_");
        // التطبيق مفتوح: الأذان يُشغَّل من الصفحة نفسها، فلا نكرره هنا.
        if (isAdhan && MainActivity.appInForeground) {
            ReminderScheduler.scheduleSaved(context);
            return;
        }
        String title = intent.getStringExtra("title");
        String body = intent.getStringExtra("body");
        if (ReminderScheduler.quietHoursActive(context)) {
            // الأذان لا يتأثر بساعات الهدوء (مثل أذان الصفحة)؛ بقية التذكيرات تتأجل.
            if (!isAdhan) {
                // يُسجَّل في السجل بحالته حتى يعرف المستخدم أن التذكير جاء وأُجّل، لا أنه لم يأت.
                NotificationHistory.recordState(context, id, title, body, "quiet");
                ReminderScheduler.scheduleSaved(context);
                return;
            }
        }
        boolean sound = intent.getBooleanExtra("sound", true);
        String soundFile = intent.getStringExtra("soundFile");
        float volume = intent.getFloatExtra("volume", 1f);
        boolean snoozeAvailable = !intent.getBooleanExtra("snoozed", false);
        ReminderPlayerService.rememberReminderForSnooze(context, id, title, body, sound, soundFile, volume);
        // تذكير بلا تسجيل مرفق (آية اليوم بعد ربطها باختيار التطبيق): يُعرض على قناة بصوت النظام
        // بدل قناة صامتة، حتى لا يصل التنبيه بلا صوت.
        boolean systemSound = sound && !isAdhan && (soundFile == null || soundFile.isEmpty());
        int verseSurah = intent.getIntExtra("verseSurah", 0);
        int verseAyah = intent.getIntExtra("verseAyah", 0);
        showNotification(context, id, title, body, snoozeAvailable, true, systemSound, verseSurah, verseAyah);
        if (sound && soundFile != null && !soundFile.isEmpty()) {
            Intent player = new Intent(context, ReminderPlayerService.class)
                    .putExtra("soundFile", soundFile)
                    .putExtra("title", title)
                    .putExtra("body", body)
                    .putExtra("notificationKey", id)
                    .putExtra("volume", volume)
                    .putExtra("snoozeAvailable", snoozeAvailable);
            try {
                if (Build.VERSION.SDK_INT >= 26) context.startForegroundService(player);
                else context.startService(player);
            } catch (Exception blocked) {
                // النظام منع بدء خدمة الصوت: نشغّل الصوت من هنا مباشرة، وإن تعذّر نعرض إشعارًا بصوت النظام.
                if (!ReminderPlayerService.playBundledSoundBestEffort(context, soundFile, volume)) {
                    showFallbackNotification(context, id, title, body);
                }
            }
        }
        ReminderScheduler.scheduleSaved(context);
    }

    private static void showFallbackNotification(Context context, String id, String title, String body) {
        try {
            if (Build.VERSION.SDK_INT < 26) return;
            ReminderScheduler.createChannels(context);
            NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (manager == null) return;
            if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return;
            Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent pending = PendingIntent.getActivity(context, ReminderScheduler.requestCode(id) ^ 0x1f3, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            Notification n = new Notification.Builder(context, "reminders_fallback")
                    .setSmallIcon(R.drawable.ic_notification)
                    .setColor(Color.rgb(196, 154, 85))
                    .setContentTitle(title == null ? "أنياس" : title)
                    .setContentText(body == null ? "حان وقت تذكيرك." : body)
                    .setAutoCancel(true)
                    .setContentIntent(pending)
                    .build();
            // بالمعرّف نفسه حتى يستبدل الإشعار الصامت بدل أن يظهر مرتين.
            manager.notify(ReminderScheduler.requestCode(id), n);
        } catch (Exception ignored) { }
    }

    static void showNotification(Context context, String id, String title, String body) {
        showNotification(context, id, title, body, true, true);
    }

    static void showNotification(Context context, String id, String title, String body, boolean snoozeAvailable) {
        showNotification(context, id, title, body, snoozeAvailable, true);
    }

    static void showTestNotification(Context context, String id, String title, String body) {
        showNotification(context, id, title, body, false, false);
    }

    private static void showNotification(Context context, String id, String title, String body, boolean snoozeAvailable, boolean recordHistory) {
        showNotification(context, id, title, body, snoozeAvailable, recordHistory, false);
    }

    private static void showNotification(Context context, String id, String title, String body, boolean snoozeAvailable, boolean recordHistory, boolean systemSound) {
        showNotification(context, id, title, body, snoozeAvailable, recordHistory, systemSound, 0, 0);
    }

    private static void showNotification(Context context, String id, String title, String body, boolean snoozeAvailable, boolean recordHistory, boolean systemSound, int verseSurah, int verseAyah) {
        ReminderScheduler.createChannels(context);
        String safeTitle = title == null || title.trim().isEmpty() ? "أنياس" : title.trim();
        String safeBody = body == null || body.trim().isEmpty() ? "حان وقت تذكيرك. افتح أنياس للتفاصيل." : body.trim();
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;
        if (Build.VERSION.SDK_INT >= 24 && !manager.areNotificationsEnabled()) {
            if (recordHistory) NotificationHistory.recordState(context, id, safeTitle, safeBody, "blocked");
            return;
        }
        if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            if (recordHistory) NotificationHistory.recordState(context, id, safeTitle, safeBody, "blocked");
            return;
        }
        manager.cancel(ReminderScheduler.requestCode(id) ^ 0x1f3);
        manager.notify(ReminderScheduler.requestCode(id), buildNotification(context, id, safeTitle, safeBody, false, snoozeAvailable, systemSound, verseSurah, verseAyah));
        if (recordHistory) NotificationHistory.record(context, id, safeTitle, safeBody);
    }

    static Notification buildNotification(Context context, String id, String title, String body, boolean ongoing) {
        return buildNotification(context, id, title, body, ongoing, true);
    }

    static Notification buildNotification(Context context, String id, String title, String body, boolean ongoing, boolean snoozeAvailable) {
        return buildNotification(context, id, title, body, ongoing, snoozeAvailable, false);
    }

    static Notification buildNotification(Context context, String id, String title, String body, boolean ongoing, boolean snoozeAvailable, boolean systemSound) {
        return buildNotification(context, id, title, body, ongoing, snoozeAvailable, systemSound, 0, 0);
    }

    static Notification buildNotification(Context context, String id, String title, String body, boolean ongoing, boolean snoozeAvailable, boolean systemSound, int verseSurah, int verseAyah) {
        String destination = destinationPage(id);
        Intent open = new Intent(context, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP)
                .putExtra("anyas_page", destination)
                .putExtra("anyas_surah", verseSurah)
                .putExtra("anyas_ayah", verseAyah);
        PendingIntent pending = PendingIntent.getActivity(context, ReminderScheduler.requestCode(id), open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent dismiss = new Intent(context, ReminderPlayerService.class)
                .setAction(ReminderPlayerService.ACTION_DISMISS)
                .putExtra("notificationKey", id);
        PendingIntent dismissPending = PendingIntent.getService(context, ReminderScheduler.requestCode(id) ^ 0x4a31, dismiss, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent snooze = new Intent(context, ReminderPlayerService.class)
                .setAction(ReminderPlayerService.ACTION_SNOOZE)
                .putExtra("notificationKey", id);
        PendingIntent snoozePending = PendingIntent.getService(context, ReminderScheduler.requestCode(id) ^ 0x2b71, snooze, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent done = new Intent(context, ReminderPlayerService.class)
                .setAction(ReminderPlayerService.ACTION_DONE)
                .putExtra("notificationKey", id);
        PendingIntent donePending = PendingIntent.getService(context, ReminderScheduler.requestCode(id) ^ 0x6d21, done, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        boolean adhanScreen = !ongoing && id != null && id.startsWith("adhan_") && ReminderScheduler.adhanScreenEnabled(context);
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(context, ongoing ? "reminder_playback" : (adhanScreen ? "adhan_screen" : (systemSound ? "reminders_fallback" : "reminders")))
                : new Notification.Builder(context).setDefaults(ongoing ? 0 : Notification.DEFAULT_VIBRATE);
        builder.setSmallIcon(R.drawable.ic_notification)
                .setColor(Color.rgb(196, 154, 85))
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new Notification.BigTextStyle().setBigContentTitle(title).bigText(body))
                .setPriority(Notification.PRIORITY_DEFAULT)
                .setVisibility(Notification.VISIBILITY_PRIVATE)
                .setOngoing(ongoing)
                .setAutoCancel(!ongoing)
                .setContentIntent(pending)
                .setCategory(ongoing ? Notification.CATEGORY_SERVICE : Notification.CATEGORY_REMINDER);
        if (adhanScreen) {
            Intent screen = new Intent(context, AdhanScreenActivity.class)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP)
                    .putExtra("id", id).putExtra("title", title).putExtra("body", body);
            PendingIntent screenPending = PendingIntent.getActivity(context, ReminderScheduler.requestCode(id) ^ 0x3c11, screen, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            builder.setContentIntent(screenPending).setFullScreenIntent(screenPending, true).setAutoCancel(false);
        }
        builder.addAction(R.drawable.ic_notif_done, "تم", donePending);
        if (snoozeAvailable && !id.startsWith("test") && !"anyas-reminder-test".equals(id)) {
            builder.addAction(R.drawable.ic_notif_snooze, "غفوة ١٠ دقائق", snoozePending);
        }
        // «إيقاف» توقف الصوت إن كان شغّالًا وتغلق الإشعار إن لم يكن؛ أدقّ من «إيقاف الصوت» للتذكيرات الصامتة.
        return builder.addAction(R.drawable.ic_notif_stop, "إيقاف", dismissPending).build();
    }

    private static String destinationPage(String id) {
        if (id == null) return "home";
        // آية اليوم: يفتح المصحف على الآية نفسها لا الصفحة الرئيسية.
        if ("notifyDailyAyah".equals(id)) return "quran";
        if (id.startsWith("notifyWard") || id.startsWith("notifySalawat")
                || "notifyAyatKursi".equals(id) || "notifyBaqiyat".equals(id)
                || "notifyFridayKahf".equals(id) || "notifyLastThird".equals(id)) return "azkar";
        if (id.startsWith("prayer_") || id.startsWith("prayerlog_") || "beforeFajrReminder".equals(id)
                || "notifyDuha".equals(id) || "notifyFridayPrayer".equals(id)
                || "notifyFridayHour".equals(id)) return "tasks";
        return "home";
    }

    static void restoreReminderNotification(Context context, String id, String title, String body) {
        restoreReminderNotification(context, id, title, body, true);
    }

    static void restoreReminderNotification(Context context, String id, String title, String body, boolean snoozeAvailable) {
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;
        manager.notify(ReminderScheduler.requestCode(id), buildNotification(context, id, title, body, false, snoozeAvailable));
    }
}
