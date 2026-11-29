package com.anyas.app;

import android.content.Context;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;

/** Posts the media notification and leaves it up so CI can screenshot the notification shade. */
public class MediaShadeShot {
    @Test public void post() throws Exception {
        Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();
        InstrumentationRegistry.getInstrumentation().getUiAutomation().grantRuntimePermission(context.getPackageName(), "android.permission.POST_NOTIFICATIONS");
        MediaControl.show(context, "أذكار الصباح", "بصوت الشيخ مشاري العفاسي", true, 42000, 612000);
        Thread.sleep(1500);
    }
}
