package com.anyas.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

/** Media-style notification for audio the user starts inside the app. Separate channel and ids from reminder and adhan playback. */
final class MediaControl {
    static final String CHANNEL = "anyas_media_controls";
    static final String ACTION = "com.anyas.app.MEDIA_CONTROL";
    static final int ID = 7300;

    private MediaControl() { }

    static void show(Context context, String title, boolean playing) {
        try {
            NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (manager == null) return;
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationChannel channel = new NotificationChannel(CHANNEL, "تحكم بتشغيل الصوت", NotificationManager.IMPORTANCE_LOW);
                channel.setSound(null, null);
                channel.setShowBadge(false);
                manager.createNotificationChannel(channel);
            }
            Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(context, CHANNEL) : new Notification.Builder(context);
            Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            b.setSmallIcon(R.drawable.ic_notification)
                    .setContentTitle(title == null || title.trim().isEmpty() ? "أنياس" : title)
                    .setContentText(playing ? "قيد التشغيل" : "متوقف مؤقتًا")
                    .setContentIntent(PendingIntent.getActivity(context, 7301, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE))
                    .setOngoing(playing)
                    .setOnlyAlertOnce(true)
                    .setVisibility(Notification.VISIBILITY_PUBLIC);
            Notification.Action toggle = new Notification.Action.Builder(
                    android.graphics.drawable.Icon.createWithResource(context, playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play),
                    playing ? "إيقاف مؤقت" : "تشغيل", command(context, playing ? "pause" : "play", 7302)).build();
            Notification.Action stop = new Notification.Action.Builder(
                    android.graphics.drawable.Icon.createWithResource(context, android.R.drawable.ic_menu_close_clear_cancel),
                    "إيقاف", command(context, "stop", 7303)).build();
            b.addAction(toggle).addAction(stop);
            b.setStyle(new Notification.MediaStyle().setShowActionsInCompactView(0, 1));
            manager.notify(ID, b.build());
        } catch (Exception ignored) { }
    }

    static void hide(Context context) {
        try {
            NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (manager != null) manager.cancel(ID);
        } catch (Exception ignored) { }
    }

    private static PendingIntent command(Context context, String cmd, int code) {
        Intent i = new Intent(context, MediaControlReceiver.class).setAction(ACTION).putExtra("cmd", cmd);
        return PendingIntent.getBroadcast(context, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
