package com.anyas.app;

import android.content.Context;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;

/** Test alerts through the app's real notification builder, left up so CI can screenshot the shade. */
public class ReminderShadeShot {
    @Test public void post() throws Exception {
        Context c = InstrumentationRegistry.getInstrumentation().getTargetContext();
        InstrumentationRegistry.getInstrumentation().getUiAutomation().grantRuntimePermission(c.getPackageName(), "android.permission.POST_NOTIFICATIONS");
        ReminderReceiver.showNotification(c, "prayer_fajr", "تنبيه تجريبي: صلاة الفجر", "هذا نص تجريبي لشكل التنبيه");
        ReminderReceiver.showNotification(c, "notifyAyatKursi", "تنبيه تجريبي: الأذكار", "هذا نص تجريبي ثانٍ لشكل التنبيه");
        Thread.sleep(800);
    }
}
