package com.anyas.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;

/**
 * تشغيل البث في الخلفية داخل خدمة أمامية: إذاعة القرآن الكريم من القاهرة،
 * أو تلاوة قارئ من قائمة التلاوات.
 * إشعار واحد بسيط بعرض محتواه: اسم ما يُشغَّل، وحالة التشغيل، وزرّا «إيقاف مؤقت/متابعة» و«إيقاف».
 * بلا نمط الوسائط ولا بطاقة وسائط النظام، فلا مساحة فارغة ولا خط زائد في اللوحة.
 */
public class RadioService extends Service {
    static final String ACTION_STOP = "com.anyas.app.action.STOP_RADIO";
    static final String ACTION_START = "com.anyas.app.action.START_RADIO";
    static final String ACTION_PAUSE = "com.anyas.app.action.PAUSE_RADIO";
    static final String ACTION_RESUME = "com.anyas.app.action.RESUME_RADIO";
    private static final String CHANNEL_ID = "radio_playback";
    private static final int NOTIF_ID = 7101;
    private static volatile boolean playing = false;

    private MediaPlayer player;
    private String currentUrl = "";
    private String currentTitle = "إذاعة القرآن الكريم";
    private boolean paused = false;

    public static boolean isPlaying() { return playing; }

    /** يوقف التشغيل إن كان يعمل — يُستدعى قبل تشغيل الأذان أو أي صوت آخر. */
    public static void stopIfPlaying(Context context) {
        if (!playing) return;
        try {
            Intent stop = new Intent(context, RadioService.class).setAction(ACTION_STOP);
            context.startService(stop);
        } catch (Exception ignored) { }
    }

    @Override public void onCreate() {
        super.onCreate();
        createChannel();
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent == null ? ACTION_START : intent.getAction();
        if (ACTION_STOP.equals(action)) {
            releasePlayer();
            playing = false;
            paused = false;
            stopForeground(true);
            // stopSelfResult: لو وصل طلب تشغيل جديد في نفس اللحظة لا نقتل الخدمة تحته.
            stopSelfResult(startId);
            return START_NOT_STICKY;
        }
        if (ACTION_PAUSE.equals(action)) {
            if (player != null && playing) {
                try { player.pause(); } catch (Exception ignored) { }
                paused = true;
                notifyState();
            }
            return START_NOT_STICKY;
        }
        if (ACTION_RESUME.equals(action)) {
            if (player != null && paused) {
                try { player.start(); } catch (Exception ignored) { }
                paused = false;
                playing = true;
                notifyState();
            }
            return START_NOT_STICKY;
        }
        String url = intent == null ? "" : intent.getStringExtra("url");
        String title = intent == null ? null : intent.getStringExtra("title");
        if (title != null && !title.trim().isEmpty()) currentTitle = title.trim();
        url = url == null ? "" : url.trim();
        startForeground(NOTIF_ID, buildNotification());
        playing = true;
        paused = false;
        if (!url.isEmpty() && !url.equals(currentUrl)) {
            // بث جديد (قارئ آخر مثلًا): نغلق السابق ونبدأ الجديد.
            releasePlayer();
            startStream(url);
        }
        return START_NOT_STICKY;
    }

    private void startStream(String url) {
        try {
            currentUrl = url;
            player = new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build());
            player.setDataSource(url);
            player.setOnPreparedListener(mp -> {
                try {
                    mp.start();
                    playing = true;
                    paused = false;
                    notifyState();
                } catch (Exception ignored) { }
            });
            player.setOnErrorListener((mp, what, extra) -> {
                fail();
                return true;
            });
            player.prepareAsync();
        } catch (Exception error) {
            fail();
        }
    }

    private void fail() {
        releasePlayer();
        playing = false;
        paused = false;
        stopForeground(true);
        stopSelf();
    }

    private void notifyState() {
        try {
            NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (manager != null) manager.notify(NOTIF_ID, buildNotification());
        } catch (Exception ignored) { }
    }

    private void releasePlayer() {
        currentUrl = "";
        if (player == null) return;
        try { player.stop(); } catch (Exception ignored) { }
        try { player.release(); } catch (Exception ignored) { }
        player = null;
    }

    @Override public void onDestroy() {
        releasePlayer();
        playing = false;
        paused = false;
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    private void createChannel() {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;
        NotificationChannel channel = new NotificationChannel(CHANNEL_ID, "تشغيل الإذاعة والتلاوات", NotificationManager.IMPORTANCE_LOW);
        channel.setDescription("إشعار تشغيل الإذاعة أو التلاوة في الخلفية");
        channel.setShowBadge(false);
        channel.setSound(null, null);
        manager.createNotificationChannel(channel);
    }

    private PendingIntent serviceIntent(String action, int code) {
        Intent intent = new Intent(this, RadioService.class).setAction(action);
        return PendingIntent.getService(this, code, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
    }

    private Notification buildNotification() {
        Intent open = new Intent(this, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent openIntent = PendingIntent.getActivity(this, 7103, open,
                PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));

        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(this, CHANNEL_ID)
                : new Notification.Builder(this);
        builder.setContentTitle(currentTitle)
                .setContentText(paused ? "متوقّف مؤقتًا" : "يُبث الآن")
                .setSmallIcon(R.drawable.ic_notification)
                .setColor(android.graphics.Color.rgb(196, 154, 85))
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setCategory(Notification.CATEGORY_TRANSPORT)
                .setContentIntent(openIntent)
                .setOngoing(true)
                .setShowWhen(false)
                .setOnlyAlertOnce(true);
        if (Build.VERSION.SDK_INT < 26) builder.setPriority(Notification.PRIORITY_LOW);

        if (paused) {
            builder.addAction(new Notification.Action.Builder(
                    android.graphics.drawable.Icon.createWithResource(this, R.drawable.ic_notif_play), "متابعة",
                    serviceIntent(ACTION_RESUME, 7104)).build());
        } else {
            builder.addAction(new Notification.Action.Builder(
                    android.graphics.drawable.Icon.createWithResource(this, R.drawable.ic_notif_pause), "إيقاف مؤقت",
                    serviceIntent(ACTION_PAUSE, 7105)).build());
        }
        builder.addAction(new Notification.Action.Builder(
                android.graphics.drawable.Icon.createWithResource(this, R.drawable.ic_notif_stop), "إيقاف",
                serviceIntent(ACTION_STOP, 7102)).build());
        return builder.build();
    }
}
