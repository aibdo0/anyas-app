package com.anyas.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.drawable.Icon;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.SystemClock;
import android.widget.RemoteViews;

/** Media notification (MediaSession + MediaStyle) for audio the user starts inside the app. Separate channel and ids from reminder and adhan playback. */
final class MediaControl {
    static final String CHANNEL = "anyas_media_controls";
    static final String ACTION = "com.anyas.app.MEDIA_CONTROL";
    static final int ID = 7300;
    private static MediaSession session;
    private static Bitmap art;

    private MediaControl() { }

    /** Sends a command to the page that owns the audio. cmd: play, pause, stop, or seek:<ms>. */
    static void dispatch(Context context, String cmd) {
        MainActivity activity = MainActivity.current;
        if (activity == null || activity.web == null) { hide(context); return; }
        final String js = "if (window.__anyasMediaCommand) window.__anyasMediaCommand('" + cmd.replaceAll("[^a-z0-9:.]", "") + "');";
        activity.web.post(() -> activity.web.evaluateJavascript(js, null));
    }

    private static synchronized MediaSession session(final Context context) {
        if (session == null) {
            final Context app = context.getApplicationContext();
            session = new MediaSession(app, "AnyasMedia");
            session.setCallback(new MediaSession.Callback() {
                @Override public void onPlay() { dispatch(app, "play"); }
                @Override public void onPause() { dispatch(app, "pause"); }
                @Override public void onStop() { dispatch(app, "stop"); }
                @Override public void onSeekTo(long pos) { dispatch(app, "seek:" + pos); }
            });
        }
        return session;
    }

    private static Bitmap art(Context context) {
        if (art == null) {
            try { art = BitmapFactory.decodeResource(context.getResources(), R.mipmap.ic_launcher); } catch (Exception ignored) { }
        }
        return art;
    }

    private static final android.os.Handler MAIN = new android.os.Handler(android.os.Looper.getMainLooper());

    /** MediaSession needs a Looper thread, and the page bridge calls arrive on other threads, so everything runs on the main thread. */
    static void show(final Context context, final String title, final String subtitle, final boolean playing, final long positionMs, final long durationMs) {
        MAIN.post(() -> showNow(context, title, subtitle, playing, positionMs, durationMs));
    }

    private static void showNow(Context context, String title, String subtitle, boolean playing, long positionMs, long durationMs) {
        try {
            NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (manager == null) return;
            String name = title == null || title.trim().isEmpty() ? "أنياس" : title.trim();
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationChannel channel = new NotificationChannel(CHANNEL, "تحكم بتشغيل الصوت", NotificationManager.IMPORTANCE_LOW);
                channel.setSound(null, null);
                channel.setShowBadge(false);
                manager.createNotificationChannel(channel);
            }
            MediaSession s = session(context);
            MediaMetadata.Builder meta = new MediaMetadata.Builder()
                    .putString(MediaMetadata.METADATA_KEY_TITLE, name)
                    .putString(MediaMetadata.METADATA_KEY_ARTIST, subtitle == null || subtitle.trim().isEmpty() ? "أنياس" : subtitle.trim());
            if (durationMs > 0) meta.putLong(MediaMetadata.METADATA_KEY_DURATION, durationMs);
            Bitmap icon = art(context);
            if (icon != null) meta.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, icon);
            s.setMetadata(meta.build());
            long actions = PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_STOP;
            if (durationMs > 0) actions |= PlaybackState.ACTION_SEEK_TO;
            s.setPlaybackState(new PlaybackState.Builder()
                    .setActions(actions)
                    .setState(playing ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, Math.max(0, positionMs), playing ? 1f : 0f, SystemClock.elapsedRealtime())
                    .build());
            s.setActive(true);

            Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(context, CHANNEL) : new Notification.Builder(context);
            Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            b.setSmallIcon(R.drawable.ic_notification)
                    .setContentTitle(name)
                    .setContentText("أنياس")
                    .setLargeIcon(icon)
                    .setColor(0xFFC49A55)
                    .setContentIntent(PendingIntent.getActivity(context, 7301, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE))
                    .setDeleteIntent(command(context, "stop", 7304))
                    .setOngoing(playing)
                    .setOnlyAlertOnce(true)
                    .setShowWhen(false)
                    .setCategory(Notification.CATEGORY_TRANSPORT)
                    .setVisibility(Notification.VISIBILITY_PUBLIC);
            String sub = subtitle == null || subtitle.trim().isEmpty() ? "أنياس" : subtitle.trim();
            RemoteViews big = new RemoteViews(context.getPackageName(), R.layout.notif_media_big);
            RemoteViews small = new RemoteViews(context.getPackageName(), R.layout.notif_media_small);
            for (RemoteViews v : new RemoteViews[]{big, small}) {
                v.setTextViewText(R.id.mcTitle, name);
                v.setTextViewText(R.id.mcSub, sub);
                v.setImageViewResource(R.id.mcPlay, playing ? R.drawable.mc_pause : R.drawable.mc_play);
                v.setOnClickPendingIntent(R.id.mcPlay, command(context, playing ? "pause" : "play", 7302));
                v.setOnClickPendingIntent(R.id.mcClose, command(context, "stop", 7303));
            }
            big.setTextViewText(R.id.mcChip, chip(name));
            big.setOnClickPendingIntent(R.id.mcBack, command(context, "back", 7305));
            big.setOnClickPendingIntent(R.id.mcFwd, command(context, "fwd", 7306));
            boolean live = durationMs < 0;
            boolean known = durationMs > 0;
            if (live) {
                big.setViewVisibility(R.id.mcBack, android.view.View.GONE);
                big.setViewVisibility(R.id.mcFwd, android.view.View.GONE);
                big.setViewVisibility(R.id.mcBar, android.view.View.GONE);
                big.setViewVisibility(R.id.mcElapsed, android.view.View.GONE);
            }
            big.setProgressBar(R.id.mcBar, 1000, known ? (int) Math.min(1000, positionMs * 1000 / durationMs) : 0, false);
            big.setTextViewText(R.id.mcElapsed, clock(positionMs));
            big.setTextViewText(R.id.mcTotal, live ? "بث مباشر" : known ? clock(durationMs) : "");
            if (Build.VERSION.SDK_INT >= 24) {
                b.setCustomContentView(small).setCustomBigContentView(big);
                // Not MediaStyle on purpose: Android 11+ shows MediaStyle notifications in its own media player and ignores this card.
                b.setStyle(new Notification.DecoratedCustomViewStyle());
            } else {
                b.addAction(new Notification.Action.Builder(Icon.createWithResource(context, playing ? R.drawable.ic_media_pause : R.drawable.ic_media_play),
                        playing ? "إيقاف مؤقت" : "تشغيل", command(context, playing ? "pause" : "play", 7302)).build());
                b.addAction(new Notification.Action.Builder(Icon.createWithResource(context, R.drawable.ic_media_stop), "إيقاف", command(context, "stop", 7303)).build());
                b.setStyle(new Notification.MediaStyle().setMediaSession(s.getSessionToken()).setShowActionsInCompactView(0, 1));
            }
            manager.notify(ID, b.build());
        } catch (Exception error) { android.util.Log.w("AnyasMedia", "show failed", error); }
    }

    static void hide(final Context context) {
        MAIN.post(() -> hideNow(context));
    }

    private static void hideNow(Context context) {
        try {
            NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (manager != null) manager.cancel(ID);
            synchronized (MediaControl.class) {
                if (session != null) { session.setActive(false); session.release(); session = null; }
            }
        } catch (Exception ignored) { }
    }

    private static String chip(String title) {
        if (title.contains("أذكار")) return "أذكار";
        if (title.contains("الأذان") || title.contains("أذان")) return "الأذان";
        if (title.contains("آية")) return "آية الكرسي";
        if (title.contains("تذكير")) return "تذكير";
        return "أنياس";
    }

    private static String clock(long ms) {
        long total = Math.max(0, ms / 1000);
        String text = String.format(java.util.Locale.US, "%d:%02d", total / 60, total % 60);
        return text.replace('0', '٠').replace('1', '١').replace('2', '٢').replace('3', '٣').replace('4', '٤').replace('5', '٥').replace('6', '٦').replace('7', '٧').replace('8', '٨').replace('9', '٩');
    }

    private static PendingIntent command(Context context, String cmd, int code) {
        Intent i = new Intent(context, MediaControlReceiver.class).setAction(ACTION).putExtra("cmd", cmd);
        return PendingIntent.getBroadcast(context, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
