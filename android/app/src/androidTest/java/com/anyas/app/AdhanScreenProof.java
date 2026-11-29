package com.anyas.app;

import static org.junit.Assert.*;

import android.app.Activity;
import android.app.Instrumentation;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.os.Build;
import android.service.notification.StatusBarNotification;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileOutputStream;
import org.junit.Test;

/** Real receiver path on an emulator: adhan notification with the screen toggle off and on, then the screen itself. */
public class AdhanScreenProof {
    private static void note(Context c, String name, String text) throws Exception {
        File d = new File(c.getExternalFilesDir(null), "render"); d.mkdirs();
        try (FileOutputStream o = new FileOutputStream(new File(d, name))) { o.write(text.getBytes("UTF-8")); }
    }
    private static void shot(Context c, String name) throws Exception {
        Bitmap b = InstrumentationRegistry.getInstrumentation().getUiAutomation().takeScreenshot();
        File d = new File(c.getExternalFilesDir(null), "render"); d.mkdirs();
        try (FileOutputStream o = new FileOutputStream(new File(d, name))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
    }
    private static StatusBarNotification adhanNote(Context c) {
        NotificationManager m = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        for (StatusBarNotification n : m.getActiveNotifications()) if (n.getId() == ReminderScheduler.requestCode("adhan_Dhuhr")) return n;
        return null;
    }
    private static Button findButton(View v, String text) {
        if (v instanceof Button && text.contentEquals(((Button) v).getText())) return (Button) v;
        if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) { Button b = findButton(((ViewGroup) v).getChildAt(i), text); if (b != null) return b; }
        return null;
    }
    private static String fire(Context c, boolean toggle) throws Exception {
        c.getSharedPreferences(ReminderScheduler.PREFS, Context.MODE_PRIVATE).edit().putString("settings", "{\"autoAdhan\":true,\"showAdhanScreen\":" + toggle + "}").commit();
        NotificationManager m = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        m.cancelAll();
        c.sendBroadcast(new Intent(c, ReminderReceiver.class).putExtra("id", "adhan_Dhuhr").putExtra("title", "حان وقت صلاة الظهر").putExtra("body", "الأذان الآن.").putExtra("sound", false));
        Thread.sleep(2500);
        StatusBarNotification n = adhanNote(c);
        if (n == null) return "notification=none";
        return "notification=shown channel=" + n.getNotification().getChannelId() + " fullScreenIntent=" + (n.getNotification().fullScreenIntent != null) + " ongoing=" + ((n.getNotification().flags & android.app.Notification.FLAG_ONGOING_EVENT) != 0);
    }
    @Test public void proof() throws Exception {
        Instrumentation inst = InstrumentationRegistry.getInstrumentation();
        Context c = inst.getTargetContext();
        try { inst.getUiAutomation().grantRuntimePermission(c.getPackageName(), "android.permission.POST_NOTIFICATIONS"); } catch (Exception e) { /* ignore */ }
        StringBuilder n = new StringBuilder();
        n.append("package=").append(c.getPackageName()).append('\n');
        n.append("sdk=").append(Build.VERSION.SDK_INT).append('\n');
        NotificationManager m = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 34) n.append("canUseFullScreenIntent=").append(m.canUseFullScreenIntent()).append('\n');
        n.append("toggleOff: ").append(fire(c, false)).append('\n');
        n.append("toggleOn: ").append(fire(c, true)).append('\n');
        n.append("channelHighImportance=").append(m.getNotificationChannel("adhan_screen") != null && m.getNotificationChannel("adhan_screen").getImportance() == NotificationManager.IMPORTANCE_HIGH).append('\n');
        shot(c, "a1-notification-state.png");
        Intent i = new Intent(c, AdhanScreenActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra("id", "adhan_Dhuhr").putExtra("title", "حان وقت صلاة الظهر").putExtra("body", "الأذان الآن.");
        final Activity a = inst.startActivitySync(i);
        Thread.sleep(1500);
        shot(c, "a2-adhan-screen.png");
        final Button stop = findButton(a.getWindow().getDecorView(), "إيقاف الصوت");
        n.append("stopButtonFound=").append(stop != null).append('\n');
        if (stop != null) { inst.runOnMainSync(stop::performClick); Thread.sleep(1500); }
        n.append("screenFinishedAfterStop=").append(a.isFinishing() || a.isDestroyed()).append('\n');
        note(c, "a-flow.txt", n.toString());
        assertNotNull(stop);
    }

    /** Layout preview of the redesigned screen: three prayer names. Screenshots only (the alarm logic is proven separately). */
    @Test public void preview() throws Exception {
        Instrumentation inst = InstrumentationRegistry.getInstrumentation();
        Context c = inst.getTargetContext();
        String suffix = InstrumentationRegistry.getArguments().getString("suffix", "");
        String[][] set = {{"Fajr", "حان وقت صلاة الفجر", "p-fajr"}, {"Dhuhr", "حان وقت صلاة الظهر", "p-dhuhr"}, {"Maghrib", "حان وقت صلاة المغرب", "p-maghrib"}};
        for (String[] s : set) {
            Intent i = new Intent(c, AdhanScreenActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP).putExtra("id", "adhan_" + s[0]).putExtra("title", s[1]).putExtra("body", "الأذان الآن.");
            final Activity a = inst.startActivitySync(i);
            Thread.sleep(1500);
            shot(c, s[2] + suffix + ".png");
            inst.runOnMainSync(a::finish);
            Thread.sleep(600);
        }
    }
}
