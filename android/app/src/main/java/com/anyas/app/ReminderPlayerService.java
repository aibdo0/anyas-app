package com.anyas.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import org.json.JSONObject;

public class ReminderPlayerService extends Service {
    static final String ACTION_DISMISS = "com.anyas.app.action.DISMISS_REMINDER";
    static final String ACTION_SNOOZE = "com.anyas.app.action.SNOOZE_REMINDER";
    static final String ACTION_DONE = "com.anyas.app.action.DONE_REMINDER";
    private static final String SNOOZE_PREFS = "anyas_snooze_reminders";
    private MediaPlayer player;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private Runnable testStop;
    private int activeStartId;
    private String notificationKey;
    private String notificationTitle;
    private String notificationBody;
    private boolean notificationRestored;
    private boolean snoozeAvailable = true;

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_DISMISS.equals(intent.getAction())) {
            dismissReminder(intent.getStringExtra("notificationKey"), startId);
            return START_NOT_STICKY;
        }
        if (intent != null && ACTION_SNOOZE.equals(intent.getAction())) {
            snoozeReminder(intent.getStringExtra("notificationKey"), startId);
            return START_NOT_STICKY;
        }
        if (intent != null && ACTION_DONE.equals(intent.getAction())) {
            completeReminder(intent.getStringExtra("notificationKey"), startId);
            return START_NOT_STICKY;
        }
        ReminderScheduler.createChannels(this);
        // الأذان والتذكير لهما الأولوية: تُوقف الإذاعة إن كانت تعمل.
        RadioService.stopIfPlaying(this);
        String file = intent == null ? "" : intent.getStringExtra("soundFile");
        String title = intent == null ? "صوت التذكير" : intent.getStringExtra("title");
        String body = intent == null ? null : intent.getStringExtra("body");
        String key = intent == null ? null : intent.getStringExtra("notificationKey");
        float volume = intent == null ? 1f : Math.max(0f, Math.min(1f, intent.getFloatExtra("volume", 1f)));
        int testDurationMs = intent == null ? 0 : intent.getIntExtra("testDurationMs", 0);
        snoozeAvailable = intent != null && intent.getBooleanExtra("snoozeAvailable", key != null && !key.startsWith("test"));
        activeStartId = startId;
        notificationKey = key == null || key.trim().isEmpty() ? "audio-playback" : key;
        notificationTitle = title == null || title.trim().isEmpty() ? "صوت التذكير" : title;
        notificationBody = body == null || body.trim().isEmpty() ? "حان وقت تذكيرك. افتح أنياس للتفاصيل." : body;
        notificationRestored = false;
        startForeground(ReminderScheduler.requestCode(notificationKey),
                ReminderReceiver.buildNotification(this, notificationKey, notificationTitle, notificationBody, true, snoozeAvailable));
        releasePlayer();
        // الأذان يُشغَّل بصوت المنبّه فيُسمع حتى في الوضع الصامت؛ بقية التذكيرات تتبع صوت الإشعارات.
        boolean isAdhanKey = key != null && key.startsWith("adhan_");
        AudioAttributes audioAttributes = new AudioAttributes.Builder()
                .setUsage(isAdhanKey ? AudioAttributes.USAGE_ALARM : AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build();
        // الصوت يُشغَّل من assets/audio مباشرة، فنسخة واحدة من الملفات تكفي التطبيق والتنبيهات معًا.
        java.io.File local = CustomAdhan.fileForMarker(this, file);
        if (local == null) local = DailyAyahAudio.resolve(this, file);
        player = local != null ? openLocalSound(local, audioAttributes) : openBundledSound(assetPath(file), audioAttributes);
        if (player == null) { finishPlayback(startId); return START_NOT_STICKY; }
        player.setVolume(volume, volume);
        player.setOnCompletionListener(done -> finishPlayback(startId));
        player.setOnErrorListener((mp, what, extra) -> { finishPlayback(startId); return true; });
        player.start();
        if (testDurationMs > 0) {
            int boundedDuration = Math.max(1000, Math.min(10000, testDurationMs));
            testStop = () -> finishPlayback(startId);
            handler.postDelayed(testStop, boundedDuration);
        }
        return START_NOT_STICKY;
    }

    private void dismissReminder(String key, int startId) {
        if (key == null || key.trim().isEmpty()) {
            stopSelfResult(startId);
            return;
        }
        android.app.NotificationManager manager = (android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (manager != null) {
            manager.cancel(ReminderScheduler.requestCode(key));
            manager.cancel(ReminderScheduler.requestCode(key) ^ 0x1f3);
        }
        releaseFallbackPlayback();
        getSharedPreferences(SNOOZE_PREFS, MODE_PRIVATE).edit().remove(key).apply();
        boolean otherReminderPlaying = notificationKey != null && !key.equals(notificationKey) && player != null;
        if (key.equals(notificationKey)) {
            releasePlayer();
            notificationRestored = true;
            stopForeground(true);
        }
        if (!otherReminderPlaying) stopSelfResult(startId);
    }

    private void snoozeReminder(String key, int startId) {
        if (key == null || key.trim().isEmpty()) {
            stopSelfResult(startId);
            return;
        }
        String saved = getSharedPreferences(SNOOZE_PREFS, MODE_PRIVATE).getString(key, null);
        if (saved == null) {
            stopSelfResult(startId);
            return;
        }
        boolean scheduled = false;
        try {
            JSONObject reminderData = new JSONObject(saved);
            Intent reminder = new Intent(this, ReminderReceiver.class)
                    .putExtra("id", key)
                    .putExtra("title", reminderData.optString("title", "تذكير من أنياس"))
                    .putExtra("body", reminderData.optString("body", "حان وقت تذكيرك."))
                    .putExtra("sound", reminderData.optBoolean("sound", false))
                    .putExtra("soundFile", reminderData.optString("soundFile", ""))
                    .putExtra("volume", (float) reminderData.optDouble("volume", 1d))
                    .putExtra("snoozed", true);
            int request = ReminderScheduler.requestCode("snooze-" + key);
            PendingIntent alarmIntent = PendingIntent.getBroadcast(this, request, reminder, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            AlarmManager alarm = (AlarmManager) getSystemService(ALARM_SERVICE);
            if (alarm != null) {
                alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + 10L * 60L * 1000L, alarmIntent);
                scheduled = true;
            }
        } catch (Exception ignored) { }
        if (scheduled) dismissReminder(key, startId);
        else stopSelfResult(startId);
    }

    private void completeReminder(String key, int startId) {
        if (key == null || key.trim().isEmpty()) {
            stopSelfResult(startId);
            return;
        }
        NotificationHistory.markLatestRead(this, key);
        dismissReminder(key, startId);
    }

    static void rememberReminderForSnooze(Context context, String id, String title, String body, boolean sound, String soundFile, float volume) {
        if (id == null || id.trim().isEmpty()) return;
        try {
            JSONObject reminder = new JSONObject()
                    .put("title", title == null ? "تذكير من أنياس" : title)
                    .put("body", body == null ? "حان وقت تذكيرك." : body)
                    .put("sound", sound)
                    .put("soundFile", soundFile == null ? "" : soundFile)
                    .put("volume", Math.max(0f, Math.min(1f, volume)));
            context.getSharedPreferences(SNOOZE_PREFS, Context.MODE_PRIVATE).edit().putString(id, reminder.toString()).apply();
        } catch (Exception ignored) { }
    }

    private void finishPlayback(int startId) {
        if (startId != activeStartId) {
            stopSelfResult(startId);
            return;
        }
        releasePlayer();
        stopForeground(true);
        if (notificationKey != null && !notificationRestored) {
            ReminderReceiver.restoreReminderNotification(this, notificationKey, notificationTitle, notificationBody, snoozeAvailable);
            notificationRestored = true;
        }
        stopSelfResult(startId);
    }

    // اسم الملف يأتي بصيغة adhkar-morning.mp3 أو audio/adhkar-morning.mp3؛ نأخذ اسم الملف فقط ونمنع أي مسار.
    static String assetPath(String file) {
        if (file == null) return "";
        String name = file.trim();
        // صوت مخصص غير محفوظ بعد: نرجع للأذان المدمج بدل الصمت.
        if (name.startsWith("custom:")) return name.endsWith(":fajr") ? "audio/fajr.mp3" : "audio/adhan.mp3";
        int query = name.indexOf('?');
        if (query >= 0) name = name.substring(0, query);
        int slash = name.lastIndexOf('/');
        if (slash >= 0) name = name.substring(slash + 1);
        if (name.isEmpty()) return "";
        String lower = name.toLowerCase(java.util.Locale.US);
        if (!lower.endsWith(".mp3") && !lower.endsWith(".m4a")) name = name + ".mp3";
        return "audio/" + name;
    }

    // احتياطي: إن منع النظام خدمة التشغيل في الخلفية نشغّل الصوت من مستقبل التنبيه نفسه مع إبقاء المعالج مستيقظًا.
    private static MediaPlayer fallbackPlayer;
    private static android.os.PowerManager.WakeLock fallbackLock;

    static boolean playBundledSoundBestEffort(Context context, String file, float volume) {
        java.io.File custom = CustomAdhan.fileForMarker(context, file);
        java.io.File local = custom != null ? custom : DailyAyahAudio.resolve(context, file);
        String asset = local == null ? assetPath(file) : "";
        if (asset.isEmpty() && local == null) return false;
        try {
            releaseFallbackPlayback();
            AudioAttributes attributes = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build();
            MediaPlayer media = new MediaPlayer();
            if (local != null) {
                media.setAudioAttributes(attributes);
                try { media.setWakeMode(context, android.os.PowerManager.PARTIAL_WAKE_LOCK); } catch (Exception ignored) { }
                media.setDataSource(local.getAbsolutePath());
                media.prepare();
            } else try (AssetFileDescriptor descriptor = context.getAssets().openFd(asset)) {
                media.setAudioAttributes(attributes);
                try { media.setWakeMode(context, android.os.PowerManager.PARTIAL_WAKE_LOCK); } catch (Exception ignored) { }
                media.setDataSource(descriptor.getFileDescriptor(), descriptor.getStartOffset(), descriptor.getLength());
                media.prepare();
            }
            media.setVolume(Math.max(0f, Math.min(1f, volume)), Math.max(0f, Math.min(1f, volume)));
            media.setOnCompletionListener(done -> releaseFallbackPlayback());
            media.setOnErrorListener((mp, what, extra) -> { releaseFallbackPlayback(); return true; });
            android.os.PowerManager power = (android.os.PowerManager) context.getSystemService(Context.POWER_SERVICE);
            if (power != null) {
                fallbackLock = power.newWakeLock(android.os.PowerManager.PARTIAL_WAKE_LOCK, "anyas:reminder-sound");
                fallbackLock.setReferenceCounted(false);
                fallbackLock.acquire(180000L);
            }
            fallbackPlayer = media;
            media.start();
            return true;
        } catch (Exception failed) {
            releaseFallbackPlayback();
            return false;
        }
    }

    static void releaseFallbackPlayback() {
        MediaPlayer media = fallbackPlayer;
        fallbackPlayer = null;
        if (media != null) {
            try { if (media.isPlaying()) media.stop(); } catch (Exception ignored) { }
            try { media.release(); } catch (Exception ignored) { }
        }
        android.os.PowerManager.WakeLock lock = fallbackLock;
        fallbackLock = null;
        if (lock != null) {
            try { if (lock.isHeld()) lock.release(); } catch (Exception ignored) { }
        }
    }

    // تلاوة منزَّلة على الجهاز (آية اليوم): تُقرأ من مساحة التطبيق الخاصة لا من الحزمة.
    private MediaPlayer openLocalSound(java.io.File file, AudioAttributes audioAttributes) {
        MediaPlayer media = new MediaPlayer();
        try {
            media.setAudioAttributes(audioAttributes);
            try { media.setWakeMode(getApplicationContext(), android.os.PowerManager.PARTIAL_WAKE_LOCK); } catch (Exception ignored) { }
            media.setDataSource(file.getAbsolutePath());
            media.prepare();
            return media;
        } catch (Exception error) {
            media.release();
            return null;
        }
    }

    private MediaPlayer openBundledSound(String asset, AudioAttributes audioAttributes) {
        if (asset.isEmpty()) return null;
        MediaPlayer media = new MediaPlayer();
        try (AssetFileDescriptor descriptor = getAssets().openFd(asset)) {
            media.setAudioAttributes(audioAttributes);
            // يبقي المعالج مستيقظًا حتى نهاية الصوت والشاشة مقفلة.
            try { media.setWakeMode(getApplicationContext(), android.os.PowerManager.PARTIAL_WAKE_LOCK); } catch (Exception ignored) { }
            media.setDataSource(descriptor.getFileDescriptor(), descriptor.getStartOffset(), descriptor.getLength());
            media.prepare();
            return media;
        } catch (Exception error) {
            media.release();
            return null;
        }
    }

    private void releasePlayer() {
        if (testStop != null) {
            handler.removeCallbacks(testStop);
            testStop = null;
        }
        if (player != null) {
            try { if (player.isPlaying()) player.stop(); } catch (Exception ignored) { }
            player.release();
            player = null;
        }
    }

    @Override public void onDestroy() {
        releasePlayer();
        if (notificationKey != null && !notificationRestored) {
            ReminderReceiver.restoreReminderNotification(this, notificationKey, notificationTitle, notificationBody, snoozeAvailable);
            notificationRestored = true;
        }
        super.onDestroy();
    }
    @Override public IBinder onBind(Intent intent) { return null; }
}
