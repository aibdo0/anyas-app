package com.anyas.app;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileOutputStream;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.junit.Test;
import static org.junit.Assert.*;

/** Real WebView screenshots of the built app: first screen, welcome preview, Quran, adhkar. */
public class WebViewShots {
    private static void js(final MainActivity a, final String s) throws Exception {
        final CountDownLatch l = new CountDownLatch(1);
        a.runOnUiThread(() -> a.web.evaluateJavascript(s, v -> l.countDown()));
        assertTrue(l.await(10, TimeUnit.SECONDS));
    }
    private static void shot(Context c, String name) throws Exception {
        Bitmap b = InstrumentationRegistry.getInstrumentation().getUiAutomation().takeScreenshot();
        File d = new File(c.getExternalFilesDir(null), "render"); d.mkdirs();
        try (FileOutputStream o = new FileOutputStream(new File(d, name))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
    }
    @Test public void shots() throws Exception {
        Instrumentation inst = InstrumentationRegistry.getInstrumentation();
        Context c = inst.getTargetContext();
        for (String perm : new String[]{"android.permission.ACCESS_FINE_LOCATION","android.permission.ACCESS_COARSE_LOCATION","android.permission.POST_NOTIFICATIONS"}) {
            try { inst.getUiAutomation().grantRuntimePermission(c.getPackageName(), perm); } catch (Exception e) { /* ignore */ }
        }
        MainActivity a = (MainActivity) inst.startActivitySync(new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        Thread.sleep(6000);
        shot(c, "wv-0-first.png");
        js(a, "(function(){var b=document.getElementById('welcomeStart')||document.querySelector('[data-welcome-start],.welcome-start');if(b)b.click();})()");
        Thread.sleep(1500);
        js(a, "(function(){var b=document.querySelector('.nav-item[data-page=\"home\"]');if(b)b.click();})()");
        Thread.sleep(1500); shot(c, "wv-1-home.png");
        js(a, "(function(){var b=document.getElementById('previewWelcomeButton');if(b)b.click();})()");
        Thread.sleep(2000); shot(c, "wv-2-welcome-preview.png");
        js(a, "(function(){document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));})()");
        Thread.sleep(800);
        js(a, "(function(){var b=document.querySelector('.nav-item[data-page=\"quran\"]');if(b)b.click();})()");
        Thread.sleep(3000); shot(c, "wv-3-quran.png");
        js(a, "(function(){var b=document.getElementById('quranBackdrop');if(b)b.click();})()");
        Thread.sleep(1500); shot(c, "wv-3b-quran-page.png");
        js(a, "(function(){var b=document.querySelector('.nav-item[data-page=\"azkar\"]');if(b)b.click();})()");
        Thread.sleep(2500); shot(c, "wv-4-azkar.png");
        js(a, "(function(){var h=document.querySelector('.azkar-group-head');if(h)h.click();})()");
        Thread.sleep(800);
        js(a, "(function(){var k=document.querySelector('.azkar-group-body .category-card')||document.querySelector('.category-card');if(k)k.click();})()");
        Thread.sleep(2500); shot(c, "wv-5-azkar-topic.png");
        js(a, "window.scrollBy(0,500);document.querySelectorAll('.page.active,[id^=page-]').forEach(function(e){e.scrollTop+=500;})");
        Thread.sleep(1200); shot(c, "wv-6-azkar-topic-scrolled.png");
        a.finish();
    }
}
