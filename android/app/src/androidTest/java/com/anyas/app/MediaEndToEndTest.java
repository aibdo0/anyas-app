package com.anyas.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import android.app.Activity;
import android.app.Instrumentation;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.service.notification.StatusBarNotification;
import androidx.test.platform.app.InstrumentationRegistry;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.junit.Test;

/** Real WebView in the real MainActivity: a page audio element plays, the notification shows its title, and the notification buttons pause, resume and stop the real element. */
public class MediaEndToEndTest {
    private static String eval(final MainActivity a, final String js) throws Exception {
        final String[] out = new String[1];
        final CountDownLatch latch = new CountDownLatch(1);
        a.runOnUiThread(() -> a.web.evaluateJavascript(js, v -> { out[0] = v; latch.countDown(); }));
        assertTrue("js returned", latch.await(10, TimeUnit.SECONDS));
        return out[0];
    }


    /** Inflates the notification's big card exactly as the system does and taps a button in it, so the real PendingIntent wiring is exercised. */
    private static void tap(final Context context, final StatusBarNotification n, final int viewId) throws Exception {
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

    private static StatusBarNotification find(NotificationManager m) {
        for (StatusBarNotification n : m.getActiveNotifications()) if (n.getId() == MediaControl.ID) return n;
        return null;
    }

    private static void waitFor(MainActivity a, String js, String expect, String what) throws Exception {
        String last = null;
        for (int i = 0; i < 40; i++) {
            last = eval(a, js);
            if (expect.equals(last)) return;
            Thread.sleep(250);
        }
        assertEquals(what, expect, last);
    }

    @Test public void notificationButtonsControlRealPageAudio() throws Exception {
        Instrumentation inst = InstrumentationRegistry.getInstrumentation();
        Context context = inst.getTargetContext();
        inst.getUiAutomation().grantRuntimePermission(context.getPackageName(), "android.permission.POST_NOTIFICATIONS");
        NotificationManager m = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        MediaControl.hide(context);
        Activity started = inst.startActivitySync(new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        final MainActivity a = (MainActivity) started;
        for (int i = 0; i < 80; i++) {
            if ("true".equals(eval(a, "typeof window.__anyasMediaCommand === 'function'"))) break;
            Thread.sleep(250);
        }
        assertEquals("page hook loaded", "true", eval(a, "typeof window.__anyasMediaCommand === 'function'"));
        // a real, long, silent WAV played by a real element with an adhkar id
        eval(a, "(function(){var n=8000*60,b=new Uint8Array(44+n),d=new DataView(b.buffer);"
                + "function s(o,t){for(var i=0;i<t.length;i++)b[o+i]=t.charCodeAt(i);}"
                + "s(0,'RIFF');d.setUint32(4,36+n,true);s(8,'WAVE');s(12,'fmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);"
                + "d.setUint32(24,8000,true);d.setUint32(28,8000,true);d.setUint16(32,1,true);d.setUint16(34,8,true);s(36,'data');d.setUint32(40,n,true);"
                + "for(var i=44;i<b.length;i++)b[i]=128;"
                + "var el=document.createElement('audio');el.id='morningWardAudio';el.src=URL.createObjectURL(new Blob([b],{type:'audio/wav'}));"
                + "document.body.appendChild(el);window.__e2e=el;el.play();return 1;})()");
        waitFor(a, "String(window.__e2e && !window.__e2e.paused && window.__e2e.currentTime > 0)", "\"true\"", "element is really playing");
        Thread.sleep(1200);
        StatusBarNotification n = find(m);
        assertNotNull("notification shown for the playing element", n);
        assertEquals("أذكار الصباح", n.getNotification().extras.getString(android.app.Notification.EXTRA_TITLE));
        // send the app to the background like a user leaving it, then use the buttons
        inst.getUiAutomation().performGlobalAction(android.accessibilityservice.AccessibilityService.GLOBAL_ACTION_HOME);
        Thread.sleep(2500);
        assertEquals("still playing in background", "\"true\"", eval(a, "String(!window.__e2e.paused)"));
        // pause button
        tap(context, n, R.id.mcPlay);
        waitFor(a, "String(window.__e2e.paused)", "\"true\"", "pause button pauses the real element");
        Thread.sleep(1200);
        n = find(m);
        assertNotNull(n);
        // resume button (play)
        tap(context, n, R.id.mcPlay);
        waitFor(a, "String(!window.__e2e.paused)", "\"true\"", "play button resumes the real element");
        Thread.sleep(1200);
        n = find(m);
        assertNotNull(n);
        // two more independent elements start (one detached like the previews), so current moves away from the first
        eval(a, "(function(){var u=window.__e2e.src;var c=document.createElement('audio');c.id='eveningWardAudio';c.src=u;document.body.appendChild(c);window.__e2c=c;c.play();"
                + "var d=new Audio(u);window.__e2d=d;d.play();return 1;})()");
        waitFor(a, "String(!window.__e2c.paused && window.__e2c.currentTime > 0)", "\"true\"", "second element playing");
        waitFor(a, "String(!window.__e2d.paused && window.__e2d.currentTime > 0)", "\"true\"", "detached element playing");
        Thread.sleep(1200);
        n = find(m);
        assertNotNull(n);
        // stop (X) button
        tap(context, n, R.id.mcClose);
        waitFor(a, "String(window.__e2e.paused)", "\"true\"", "X button stops the real element");
        waitFor(a, "String(window.__e2c.paused && window.__e2d.paused && window.__e2.paused)".replace("__e2.paused", "__e2e.paused"), "\"true\"", "X also stops the other started elements");
        Thread.sleep(1500);
        assertTrue("X dismisses the notification", find(m) == null);
        double pos = Double.parseDouble(eval(a, "String(window.__e2e.currentTime)").replace("\"", ""));
        assertTrue("stop rewinds", pos < 1.0);
        a.finish();
    }
}
