package com.anyas.app;

import android.content.Context;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;

/** Arms a REAL adhan alarm through ReminderScheduler (AlarmManager), so the OS fires it later. Args: toggle=true|false, delay=seconds. */
public class AdhanAlarmArm {
    @Test public void arm() throws Exception {
        Context c = InstrumentationRegistry.getInstrumentation().getTargetContext();
        android.os.Bundle args = InstrumentationRegistry.getArguments();
        boolean toggle = "true".equals(args.getString("toggle", "false"));
        long delay = Long.parseLong(args.getString("delay", "75"));
        long at = System.currentTimeMillis() + delay * 1000L;
        String json = "{\"autoAdhan\":true,\"adhanSound\":true,\"showAdhanScreen\":" + toggle
                + ",\"prayersSyncedAt\":" + System.currentTimeMillis()
                + ",\"adhanTimes\":{\"Dhuhr\":[" + at + "]}}";
        c.getSharedPreferences(ReminderScheduler.PREFS, Context.MODE_PRIVATE).edit().putString("settings", json).commit();
        ((android.app.NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).cancelAll();
        ReminderScheduler.scheduleSaved(c);
    }
}
