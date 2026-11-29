package com.anyas.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import android.app.Notification;
import android.app.NotificationManager;
import android.content.Context;
import android.service.notification.StatusBarNotification;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;

/** Real Android runtime check of the media notification: posts, shows title and two actions, play state changes, receiver and hide remove it. */
public class MediaControlTest {
    private static StatusBarNotification find(NotificationManager m) {
        for (StatusBarNotification n : m.getActiveNotifications()) if (n.getId() == MediaControl.ID) return n;
        return null;
    }


    /** Inflates the notification's big card exactly as the system does and taps a button in it, so the real PendingIntent wiring is exercised. */
    static void tap(final Context context, final StatusBarNotification n, final int viewId) throws Exception {
        final android.widget.RemoteViews rv = n.getNotification().bigContentView;
        assertNotNull("big card present", rv);
        final Exception[] err = new Exception[1];
        androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
            try {
                android.view.View root = rv.apply(context, new android.widget.FrameLayout(context));
                android.view.View target = root.findViewById(viewId);
                if (target == null) throw new IllegalStateException("button not found");
                target.performClick();
            } catch (Exception e) { err[0] = e; }
        });
        if (err[0] != null) throw err[0];
    }

    private static StatusBarNotification waitFind(NotificationManager m, boolean present) throws Exception {
        StatusBarNotification n = null;
        for (int i = 0; i < 30; i++) {
            n = find(m);
            if ((n != null) == present) return n;
            Thread.sleep(200);
        }
        return n;
    }

    @Test public void notificationLifecycle() throws Exception {
        Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();
        InstrumentationRegistry.getInstrumentation().getUiAutomation().grantRuntimePermission(context.getPackageName(), "android.permission.POST_NOTIFICATIONS");
        NotificationManager m = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        MediaControl.hide(context);
        MediaControl.show(context, "سورة الكهف", "بصوت الشيخ مشاري العفاسي", true, 12000, 180000);
        StatusBarNotification n = waitFind(m, true);
        assertNotNull("notification posted", n);
        assertEquals("سورة الكهف", n.getNotification().extras.getString(Notification.EXTRA_TITLE));
        assertNotNull("custom big card", n.getNotification().bigContentView);
        assertTrue("playing is ongoing", (n.getNotification().flags & Notification.FLAG_ONGOING_EVENT) != 0);
        assertEquals(MediaControl.CHANNEL, n.getNotification().getChannelId());
        MediaControl.show(context, "سورة الكهف", "بصوت الشيخ مشاري العفاسي", false, 12000, 180000);
        Thread.sleep(300);
        n = waitFind(m, true);
        assertNotNull(n);
        assertTrue("paused is not ongoing", (n.getNotification().flags & Notification.FLAG_ONGOING_EVENT) == 0);
        // pause button path with no page attached: receiver must clear the notification, not crash
        tap(context, n, R.id.mcPlay);
        Thread.sleep(1500);
        assertTrue("receiver removed it when no page", find(m) == null);
        MediaControl.show(context, "x", "بصوت الشيخ مشاري العفاسي", true, 0, 0);
        Thread.sleep(500);
        MediaControl.hide(context);
        Thread.sleep(500);
        assertTrue("hide removes it", find(m) == null);
    }
}
