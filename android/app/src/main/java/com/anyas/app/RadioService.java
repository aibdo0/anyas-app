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
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.IBinder;

/**
 * تشغيل البث في الخلفية داخل خدمة أمامية: إذاعة القرآن الكريم من القاهرة،
 * أو تلاوة قارئ من قائمة التلاوات. إشعار واحد بنمط الوسائط يحمل اسم ما يُشغَّل
 * وزر إيقاف، ويظهر في لوحة الإشعارات وشاشة القفل، ويُزال عند الإيقاف أو الخطأ.
 */
public class RadioService extends Service {
    static final String ACTION_STOP = "com.anyas.app.action.STOP_RADIO";
    static final String ACTION_START = "com.anyas.app.action.START_RADIO";
    private static final String CHANNEL_ID = "radio_playback";
    private static final int NOTIF_ID = 7101;
    private static volatile boolean playing = false;

    private MediaPlayer player;
    private MediaSession session;
    private String currentUrl = "";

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
        try {
            session = new MediaSession(this, "anyas-radio");
            session.setActive(true);
        } catch (Exception ignored) { session = null; }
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
        url = url == null ? "" : url.trim();
        startForeground(NOTIF_ID, buildNotification(title));
        playing = true;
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
                    setSessionState(PlaybackState.STATE_PLAYING);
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
        stopForeground(true);
        stopSelf();
    }

    private void setSessionState(int state) {
        if (session == null) return;
        try {
            session.setPlaybackState(new PlaybackState.Builder()
                    .setState(state, PlaybackState.PLAYBACK_POSITION_UNKNOWN, 1f)
                    .setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_STOP)
                    .build());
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
        if (session != null) {
            try { session.setActive(false); session.release(); } catch (Exception ignored) { }
            session = null;
        }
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
                .setContentText("يُبث الآن — اضغط إيقاف لإنهاء التشغيل")
                .setSmallIcon(R.drawable.ic_notification)
                .setColor(android.graphics.Color.rgb(196, 154, 85))
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setCategory(Notification.CATEGORY_TRANSPORT)
                .setContentIntent(openIntent)
                .setOngoing(true)
                .setOnlyAlertOnce(true);
        Notification.Action stopAction = new Notification.Action.Builder(
                android.graphics.drawable.Icon.createWithResource(this, R.drawable.ic_notif_stop), "إيقاف", stopIntent).build();
        builder.addAction(stopAction);
        try {
            Notification.MediaStyle style = new Notification.MediaStyle().setShowActionsInCompactView(0);
            if (session != null) style.setMediaSession(session.getSessionToken());
            builder.setStyle(style);
        } catch (Exception ignored) { }
        return builder.build();
    }
}
