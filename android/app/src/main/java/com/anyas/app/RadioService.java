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
 * تشغيل إذاعة القرآن الكريم في الخلفية داخل خدمة أمامية، مع إشعار واحد واضح
 * يحمل اسم الإذاعة وزر إيقاف. الصوت يتوقف عند بدء الأذان أو أي تذكير صوتي.
 */
public class RadioService extends Service {
    static final String ACTION_STOP = "com.anyas.app.action.STOP_RADIO";
    static final String ACTION_START = "com.anyas.app.action.START_RADIO";
    private static final String CHANNEL_ID = "radio_playback";
    private static final int NOTIF_ID = 7101;
    private static volatile boolean playing = false;

    private MediaPlayer player;

    public static boolean isPlaying() { return playing; }

    /** يوقف الإذاعة إن كانت تعمل — يُستدعى قبل تشغيل الأذان أو أي صوت آخر. */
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
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            releasePlayer();
            playing = false;
            stopForeground(true);
            stopSelf();
            return START_NOT_STICKY;
        }
        String url = intent == null ? "" : intent.getStringExtra("url");
        String title = intent == null ? null : intent.getStringExtra("title");
        if (title == null || title.trim().isEmpty()) title = "إذاعة القرآن الكريم";
        startForeground(NOTIF_ID, buildNotification(title));
        playing = true;
        if (player == null && url != null && !url.trim().isEmpty()) startStream(url.trim());
        return START_NOT_STICKY;
    }

    private void startStream(String url) {
        try {
            player = new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build());
            player.setDataSource(url);
            player.setOnPreparedListener(mp -> { try { mp.start(); } catch (Exception ignored) { } });
            player.setOnErrorListener((mp, what, extra) -> { releasePlayer(); playing = false; stopForeground(true); stopSelf(); return true; });
            player.prepareAsync();
        } catch (Exception error) {
            releasePlayer();
            playing = false;
            stopForeground(true);
            stopSelf();
        }
    }

    private void releasePlayer() {
        if (player == null) return;
        try { player.stop(); } catch (Exception ignored) { }
        try { player.release(); } catch (Exception ignored) { }
        player = null;
    }

    @Override public void onDestroy() {
        releasePlayer();
        playing = false;
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    private void createChannel() {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;
        NotificationChannel channel = new NotificationChannel(CHANNEL_ID, "تشغيل الإذاعة", NotificationManager.IMPORTANCE_LOW);
        channel.setDescription("إشعار تشغيل إذاعة القرآن الكريم في الخلفية");
        channel.setShowBadge(false);
        channel.setSound(null, null);
        manager.createNotificationChannel(channel);
    }

    private Notification buildNotification(String title) {
        Intent stop = new Intent(this, RadioService.class).setAction(ACTION_STOP);
        PendingIntent stopIntent = PendingIntent.getService(this, 7102, stop,
                PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
        Intent open = new Intent(this, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent openIntent = PendingIntent.getActivity(this, 7103, open,
                PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));

        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(this, CHANNEL_ID)
                : new Notification.Builder(this);
        builder.setContentTitle(title)
                .setContentText("بث مباشر الآن — اضغط إيقاف لإنهاء التشغيل")
                .setSmallIcon(R.drawable.ic_notification)
                .setContentIntent(openIntent)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setVisibility(Notification.VISIBILITY_PUBLIC);
        Notification.Action stopAction = new Notification.Action.Builder(null, "إيقاف", stopIntent).build();
        builder.addAction(stopAction);
        return builder.build();
    }
}
