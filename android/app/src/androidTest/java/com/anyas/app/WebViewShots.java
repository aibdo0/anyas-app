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
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.*;

/** Real WebView screenshots of the built app: first screen, welcome preview, Quran, adhkar. */
public class WebViewShots {
    private static void js(final MainActivity a, final String s) throws Exception {
        final CountDownLatch l = new CountDownLatch(1);
        a.runOnUiThread(() -> a.web.evaluateJavascript(s, v -> l.countDown()));
        assertTrue(l.await(10, TimeUnit.SECONDS));
    }
    private static String jsRet(final MainActivity a, final String s) throws Exception {
        final CountDownLatch l = new CountDownLatch(1); final String[] out = new String[1];
        a.runOnUiThread(() -> a.web.evaluateJavascript(s, v -> { out[0] = v; l.countDown(); }));
        assertTrue(l.await(10, TimeUnit.SECONDS)); return out[0];
    }
    private static void note(Context c, String name, String text) throws Exception {
        File d = new File(c.getExternalFilesDir(null), "render"); d.mkdirs();
        try (FileOutputStream o = new FileOutputStream(new File(d, name))) { o.write(text.getBytes("UTF-8")); }
    }
    private static android.service.notification.StatusBarNotification findCard(Context c) {
        android.app.NotificationManager m = (android.app.NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        for (android.service.notification.StatusBarNotification n : m.getActiveNotifications()) if (n.getId() == MediaControl.ID) return n;
        return null;
    }
    private static void tapCard(final Context c, final int viewId) throws Exception {
        final android.service.notification.StatusBarNotification n = findCard(c);
        assertNotNull("card present", n);
        final android.widget.RemoteViews rv = n.getNotification().bigContentView;
        final Exception[] err = new Exception[1];
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
            try {
                android.view.View root = rv.apply(c, new android.widget.FrameLayout(c));
                android.view.View target = root.findViewById(viewId);
                if (target == null) throw new IllegalStateException("button not found " + viewId);
                target.performClick();
            } catch (Exception e) { err[0] = e; }
        });
        if (err[0] != null) throw err[0];
    }
    private static int rid(Context c, String n) { return c.getResources().getIdentifier(n, "id", c.getPackageName()); }
    private static String radioState(MainActivity a) throws Exception {
        return jsRet(a, "(function(){var x=document.getElementById('radioAudio');var r=document.querySelector('.rd-row[data-slug=\"mix\"]');return JSON.stringify({t:+x.currentTime.toFixed(1),paused:x.paused,src:!!x.getAttribute('src'),txt:r.querySelector('.rd-state').textContent});})()");
    }
    private static void playMix(MainActivity a) throws Exception {
        js(a, "(function(){var b=document.querySelector('.rd-row[data-slug=\"mix\"] button');if(b&&b.textContent.indexOf('تشغيل')>=0)b.click();})()");
        for (int i = 0; i < 20; i++) { Thread.sleep(2000); String r = jsRet(a, "(function(){var x=document.getElementById('radioAudio');return String(!x.paused&&x.currentTime>1);})()"); if (r != null && r.contains("true")) return; }
    }
    private static void shot(Context c, String name) throws Exception {
        Bitmap b = InstrumentationRegistry.getInstrumentation().getUiAutomation().takeScreenshot();
        File d = new File(c.getExternalFilesDir(null), "render"); d.mkdirs();
        try (FileOutputStream o = new FileOutputStream(new File(d, name))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
    }
    private static float[] center(MainActivity a, String sel) throws Exception {
        String r = jsRet(a, "(function(){var e=document.querySelector('" + sel + "');if(!e)return '';e.scrollIntoView({block:'center'});var b=e.getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2,window.devicePixelRatio].join(',');})()");
        assertNotNull(r); r = r.replace("\"", "");
        assertTrue("no element " + sel, r.length() > 0);
        Thread.sleep(400);
        r = jsRet(a, "(function(){var e=document.querySelector('" + sel + "');var b=e.getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2,window.devicePixelRatio].join(',');})()").replace("\"", "");
        String[] p = r.split(",");
        final int[] loc = new int[2]; final CountDownLatch l = new CountDownLatch(1);
        a.runOnUiThread(() -> { a.web.getLocationOnScreen(loc); l.countDown(); });
        assertTrue(l.await(5, TimeUnit.SECONDS));
        float d = Float.parseFloat(p[2]);
        return new float[]{loc[0] + Float.parseFloat(p[0]) * d, loc[1] + Float.parseFloat(p[1]) * d};
    }
    private static void touch(float x, float y, long holdMs) throws Exception {
        android.app.UiAutomation ua = InstrumentationRegistry.getInstrumentation().getUiAutomation();
        long t = android.os.SystemClock.uptimeMillis();
        android.view.MotionEvent dn = android.view.MotionEvent.obtain(t, t, android.view.MotionEvent.ACTION_DOWN, x, y, 0);
        dn.setSource(android.view.InputDevice.SOURCE_TOUCHSCREEN);
        ua.injectInputEvent(dn, true);
        Thread.sleep(holdMs);
        long t2 = android.os.SystemClock.uptimeMillis();
        android.view.MotionEvent up = android.view.MotionEvent.obtain(t, t2, android.view.MotionEvent.ACTION_UP, x, y, 0);
        up.setSource(android.view.InputDevice.SOURCE_TOUCHSCREEN);
        ua.injectInputEvent(up, true);
        dn.recycle(); up.recycle();
    }
    private static void tap(MainActivity a, String sel) throws Exception { float[] c = center(a, sel); touch(c[0], c[1], 60); }
    private static void hold(MainActivity a, String sel) throws Exception { float[] c = center(a, sel); touch(c[0], c[1], 1100); }
    @Test public void quranFlow() throws Exception {
        Instrumentation inst = InstrumentationRegistry.getInstrumentation();
        Context c = inst.getTargetContext();
        MainActivity a = (MainActivity) inst.startActivitySync(new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        Thread.sleep(6000);
        js(a, "(function(){var b=document.getElementById('welcomeStart')||document.querySelector('[data-welcome-start],.welcome-start');if(b)b.click();})()");
        Thread.sleep(1500);
        js(a, "window.confirm=function(){return true;};localStorage.removeItem('anyas_quran_favs');");
        StringBuilder n = new StringBuilder();
        tap(a, ".nav-item[data-page=quran]"); Thread.sleep(3500);
        hold(a, ".quran-ayah[data-s=\"1\"][data-a=\"2\"]"); Thread.sleep(1200);
        shot(c, "q1-verse-sheet-by-longpress.png");
        n.append("sheetOpen=").append(jsRet(a, "String(!document.getElementById('quranVerseSheet').hidden)")).append('\n');
        tap(a, "#quranFav"); Thread.sleep(800);
        shot(c, "q2-star-tapped.png");
        n.append("afterStar=").append(jsRet(a, "JSON.stringify({pressed:document.getElementById('quranFav').getAttribute('aria-pressed'),favs:localStorage.getItem('anyas_quran_favs')})")).append('\n');
        js(a, "document.getElementById('quranBackdrop').click();"); Thread.sleep(600);
        tap(a, ".quran-ayah[data-s=\"1\"][data-a=\"3\"]"); Thread.sleep(800);
        shot(c, "q3-reader-toolbar-visible.png");
        n.append("toolbarOnReader=").append(jsRet(a, "String(!document.getElementById('quranToolbar').hidden)")).append('\n');
        tap(a, ".nav-item[data-page=more]"); Thread.sleep(1500);
        shot(c, "q4-more-after-real-nav.png");
        n.append("toolbarAfterMoreNav=").append(jsRet(a, "String(!document.getElementById('quranToolbar').hidden)")).append('\n');
        tap(a, "[data-more-go=saved]"); Thread.sleep(1500);
        tap(a, "#savedTabs [data-sv=ayah]"); Thread.sleep(1200);
        shot(c, "q5-saved-ayah-real-nav.png");
        n.append("savedAyah=").append(jsRet(a, "JSON.stringify({cards:document.querySelectorAll('#savedList .sv-card').length,tb:!document.getElementById('quranToolbar').hidden,src:(document.querySelector('#savedList .sv-src')||{}).textContent})")).append('\n');
        tap(a, "#savedList [data-sa=del]"); Thread.sleep(900);
        n.append("afterRemove=").append(jsRet(a, "JSON.stringify({cards:document.querySelectorAll('#savedList .sv-card').length,favs:localStorage.getItem('anyas_quran_favs')})")).append('\n');
        tap(a, ".nav-item[data-page=more]"); Thread.sleep(1200);
        tap(a, "[data-more-go=radio]"); Thread.sleep(2000);
        shot(c, "q6-radio-real-nav.png");
        n.append("toolbarOnRadio=").append(jsRet(a, "String(!document.getElementById('quranToolbar').hidden)")).append('\n');
        // programmatic path: toolbar open, then goToPage (not a nav tap)
        tap(a, ".nav-item[data-page=quran]"); Thread.sleep(2500);
        tap(a, ".quran-ayah[data-s=\"1\"][data-a=\"3\"]"); Thread.sleep(600);
        n.append("tbBefore=").append(jsRet(a, "String(!document.getElementById('quranToolbar').hidden)")).append('\n');
        js(a, "window.goToPage('saved');"); Thread.sleep(1200);
        shot(c, "q7-after-goToPage-saved.png");
        n.append("tbAfterGoToPage=").append(jsRet(a, "String(!document.getElementById('quranToolbar').hidden)")).append('\n');
        note(c, "q-flow.txt", n.toString());
    }
    @Test public void notifHistory() throws Exception {
        Instrumentation inst = InstrumentationRegistry.getInstrumentation();
        Context c = inst.getTargetContext();
        for (String perm : new String[]{"android.permission.POST_NOTIFICATIONS"}) {
            try { inst.getUiAutomation().grantRuntimePermission(c.getPackageName(), perm); } catch (Exception e) { /* ignore */ }
        }
        MainActivity a = (MainActivity) inst.startActivitySync(new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        Thread.sleep(6000);
        js(a, "(function(){var b=document.getElementById('welcomeStart')||document.querySelector('[data-welcome-start],.welcome-start');if(b)b.click();})()");
        Thread.sleep(1500);
        js(a, "window.confirm=function(){return true;};window.AnyasAndroid.clearNotificationHistory();");
        StringBuilder n = new StringBuilder();
        n.append("emptyBefore=").append(jsRet(a, "window.AnyasAndroid.getNotificationHistory()")).append('\n');
        shot(c, "n0-home-bell.png");
        tap(a, "#notifLogButton"); Thread.sleep(1500);
        n.append("openedFromHomeBellActive=").append(jsRet(a, "String(document.getElementById('page-notif-log').classList.contains('active'))")).append('\n');
        shot(c, "n1-empty.png");
        // real receiver path: the same broadcast the alarm manager sends for a scheduled reminder, no sound
        String[][] alerts = {{"notifyWardMorning", "أذكار الصباح", "حان وقت أذكار الصباح. افتح أنياس للتفاصيل."}, {"notifyHadith", "حديث اليوم", "إنما الأعمال بالنيات"}, {"notifyDailyAyah", "آية اليوم", "افتح أنياس لقراءة آية اليوم."}};
        for (String[] al : alerts) {
            c.sendBroadcast(new Intent(c, ReminderReceiver.class).putExtra("id", al[0]).putExtra("title", al[1]).putExtra("body", al[2]).putExtra("sound", false));
            Thread.sleep(1200);
        }
        n.append("afterBroadcasts=").append(jsRet(a, "window.AnyasAndroid.getNotificationHistory()")).append('\n');
        tap(a, "#nhBack"); Thread.sleep(900);
        n.append("backFromBellHomeActive=").append(jsRet(a, "String(document.getElementById('page-home').classList.contains('active'))")).append('\n');
        tap(a, "#notifLogButton"); Thread.sleep(1500);
        shot(c, "n2-populated.png");
        n.append("cards=").append(jsRet(a, "String(document.querySelectorAll('#nhList .nh-item').length)")).append('\n');
        n.append("unreadStillUnreadAfterOpen=").append(jsRet(a, "String(JSON.parse(window.AnyasAndroid.getNotificationHistory()).every(function(x){return !x.read}))")).append('\n');
        js(a, "window.scrollTo(0, 1000000); var pg=document.getElementById('page-notif-log'); if(pg) pg.scrollTop=1000000; document.querySelectorAll('*').forEach(function(e){ if(e.scrollHeight>e.clientHeight+20 && getComputedStyle(e).overflowY.match(/auto|scroll/)) e.scrollTop=1000000; });"); Thread.sleep(900);
        n.append("lastCardBottomVsNavTop=").append(jsRet(a, "(function(){var it=document.querySelectorAll('#nhList .nh-item');var l=it[it.length-1].getBoundingClientRect();var nv=document.querySelector('.bottom-nav, nav, .nav')||document.querySelector('.nav-item').parentElement;var r=nv.getBoundingClientRect();return Math.round(l.bottom)+' vs '+Math.round(r.top)+' clear='+(l.bottom<=r.top+1);})()")).append('\n');
        shot(c, "n2b-scrolled-bottom.png");
        js(a, "window.scrollTo(0,0); document.querySelectorAll('*').forEach(function(e){e.scrollTop=0;});"); Thread.sleep(500);
        tap(a, "#nhList [data-nh-del]"); Thread.sleep(800);
        n.append("afterDeleteCards=").append(jsRet(a, "String(document.querySelectorAll('#nhList .nh-item').length)")).append('\n');
        shot(c, "n3-after-delete.png");
        tap(a, "#nhBack"); Thread.sleep(900);
        tap(a, ".nav-item[data-page=more]"); Thread.sleep(1000);
        tap(a, "[data-more-go=notif-log]"); Thread.sleep(1200);
        tap(a, "#nhBack"); Thread.sleep(900);
        n.append("backFromMoreEntryMoreActive=").append(jsRet(a, "String(document.getElementById('page-more').classList.contains('active'))")).append('\n');
        note(c, "n-flow.txt", n.toString());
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
        for (int qi = 0; qi < 2; qi++) {
            js(a, "window.goToPage('home');");
            Thread.sleep(800);
            js(a, "(function(){var b=document.querySelector('.nav-item[data-page=quran]');if(b)b.click();})()");
            Thread.sleep(2500);
            note(c, "wv-quran-state-" + qi + ".txt", jsRet(a, "(function(){return JSON.stringify({list:!document.getElementById('quranListView').hidden,last:localStorage.getItem('anyas_quran_last')});})()"));
            shot(c, "wv-18-quran-reentry-" + qi + ".png");
        }
        js(a, "(function(){var b=document.querySelector('.nav-item[data-page=\"azkar\"]');if(b)b.click();})()");
        Thread.sleep(2500); shot(c, "wv-4-azkar.png");
        js(a, "(function(){var h=document.querySelector('.azkar-group-head');if(h)h.click();})()");
        Thread.sleep(800);
        js(a, "(function(){var k=document.querySelector('.azkar-group-body .category-card')||document.querySelector('.category-card');if(k)k.click();})()");
        Thread.sleep(2500); shot(c, "wv-5-azkar-topic.png");
        js(a, "window.scrollBy(0,500);document.querySelectorAll('.page.active,[id^=page-]').forEach(function(e){e.scrollTop+=500;})");
        Thread.sleep(1200); shot(c, "wv-6-azkar-topic-scrolled.png");
        // seeded plans with start dates in the past simulate calendar days passing (not a real midnight)
        js(a, "(function(){function k(n){var d=new Date();d.setDate(d.getDate()-n);return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}"
                + "localStorage.setItem('anyas_khatma_plan',JSON.stringify({days:30,start:k(3),done:[1,2]}));"
                + "localStorage.setItem('anyas_fajr40',JSON.stringify({start:k(10),done:[1,2,3,5,10]}));location.reload();})()");
        Thread.sleep(6000);
        js(a, "(function(){var h=document.getElementById('welcomeStart')||document.querySelector('[data-welcome-start],.welcome-start');if(h)h.click();document.querySelector('.nav-item[data-page=\"quran\"]').click();})()");
        Thread.sleep(4000);
        js(a, "(function(){var g=document.getElementById('quranTbIndex')||document.getElementById('quranTbPage');if(g)g.click();})()");
        Thread.sleep(2500);
        js(a, "(function(){var l=document.getElementById('quranListView');if(l&&l.hidden){var g=document.getElementById('quranTbIndex');if(g)g.click();}})()");
        Thread.sleep(2500); shot(c, "wv-7-khatma-day4.png");
        js(a, "(function(){var b=document.getElementById('quranBackdrop');if(b)b.click();window.goToPage('worship');})()");
        Thread.sleep(2000); shot(c, "wv-8-fajr40-day11.png");
        js(a, "(function(){function k(n){var d=new Date();d.setDate(d.getDate()-n);return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}"
                + "localStorage.setItem('anyas_fajr40',JSON.stringify({start:k(45),done:[1,2,3,5,10,40]}));location.reload();})()");
        Thread.sleep(6000);
        js(a, "(function(){var h=document.getElementById('welcomeStart')||document.querySelector('[data-welcome-start],.welcome-start');if(h)h.click();window.goToPage('worship');})()");
        Thread.sleep(2000); shot(c, "wv-9-fajr40-after-day40.png");
        js(a, "window.goToPage('more');");
        Thread.sleep(1500); shot(c, "wv-10-more-names-row.png");
        js(a, "(function(){var b=document.querySelector('[data-more-go=\"names\"]');if(b)b.click();})()");
        Thread.sleep(3500); shot(c, "wv-11-names.png");
        js(a, "window.scrollBy(0,1300);document.querySelectorAll('.page.active').forEach(function(e){e.scrollTop+=1300;})");
        Thread.sleep(1200); shot(c, "wv-12-names-scrolled.png");
        js(a, "window.goToPage('tasks');window.scrollTo(0,0);");
        Thread.sleep(2000);
        js(a, "(function(){var t=document.getElementById('ywTl');if(t)t.scrollIntoView({block:'center'});})()");
        Thread.sleep(1200); shot(c, "wv-16-yawm-stations.png");
        js(a, "window.goToPage('settings');window.scrollTo(0,0);");
        Thread.sleep(1500);
        for (int gi = 0; gi < 5; gi++) {
            js(a, "(function(i){var ts=document.querySelectorAll('#page-settings .settings-section-toggle');ts.forEach(function(t,k){var open=t.getAttribute('aria-expanded')==='true';if(k===i&&!open)t.click();if(k!==i&&open)t.click();});if(ts[i])ts[i].scrollIntoView({block:'start'});})(" + gi + ")");
            Thread.sleep(1200); shot(c, "wv-17-settings-" + gi + ".png");
        }
        jsRet(a, "(function(){return String(!!document.getElementById('page-prayer-report'))+'|'+document.querySelectorAll('#page-settings .settings-section-toggle').length;})()");
        // new pages: reminder level, saved list, travel card, after-adhan dua card sheet
        js(a, "(function(){document.querySelectorAll('#page-settings .settings-section-toggle').forEach(function(t){if(t.getAttribute('aria-expanded')!=='true')t.click();});var r=document.getElementById('reminderLevelControl');if(r)r.scrollIntoView({block:'center'});})()");
        Thread.sleep(1500); shot(c, "wv-19-reminder-level.png");
        note(c, "wv-reminder-level.txt", jsRet(a, "(function(){var r=document.getElementById('reminderLevelControl');var c=document.getElementById('reminderLevelCurrent');return JSON.stringify({ctl:!!r,vis:r&&r.offsetHeight>0,btns:r?r.querySelectorAll('button').length:0,cur:c?c.textContent:null,key:localStorage.getItem('anyas_reminderLevel')});})()"));
        js(a, "(function(){localStorage.setItem('anyas_saved_hadeeth',JSON.stringify([{id:'h1',text:'مثال لحديث محفوظ للتجربة',src:'تجربة'}]));window.goToPage('saved');window.scrollTo(0,0);})()");
        Thread.sleep(2000); shot(c, "wv-20-saved-list.png");
        note(c, "wv-saved-state.txt", jsRet(a, "(function(){return JSON.stringify({tabs:document.querySelectorAll('#savedTabs button').length,items:document.querySelectorAll('#savedList > *').length,txt:document.getElementById('savedTabs').innerText});})()"));
        js(a, "window.goToPage('tasks');window.scrollTo(0,0);");
        Thread.sleep(2000);
        js(a, "(function(){var t=document.getElementById('ywTravel');if(t)t.scrollIntoView({block:'center'});})()");
        Thread.sleep(1200); shot(c, "wv-21-travel-card.png");
        js(a, "(function(){var b=document.querySelector('[data-adhan-dua]');if(b){b.scrollIntoView({block:'center'});b.click();}})()");
        Thread.sleep(1500); shot(c, "wv-22-after-adhan-dua.png");
        note(c, "wv-dua-sheet.txt", jsRet(a, "(function(){var w=document.getElementById('ywSheet');return JSON.stringify({sheet:!!w,txt:w?w.innerText.slice(0,200):null});})()"));
        js(a, "(function(){var w=document.getElementById('ywSheet');if(w)w.remove();})()");
        // interactive checks (confirm() auto-accepted in this harness only; the real native confirm dialog is not exercised)
        js(a, "window.confirm=function(){return true;};localStorage.removeItem('anyas_saved_hadeeth');window.goToPage('home');window.scrollTo(0,0);");
        Thread.sleep(2500);
        js(a, "(function(){var b=document.querySelector('[data-save-daily=hadith]');if(b){b.scrollIntoView({block:'center'});}})()");
        Thread.sleep(800);
        String before = jsRet(a, "(function(){var b=document.querySelector('[data-save-daily=hadith]');return JSON.stringify({btn:b?b.textContent:null,n:JSON.parse(localStorage.getItem('anyas_saved_hadeeth')||'[]').length});})()");
        js(a, "(function(){var b=document.querySelector('[data-save-daily=hadith]');if(b)b.click();})()");
        Thread.sleep(800); shot(c, "wv-23-home-hadith-saved.png");
        String afterSave = jsRet(a, "(function(){var b=document.querySelector('[data-save-daily=hadith]');return JSON.stringify({btn:b?b.textContent:null,pressed:b&&b.getAttribute('aria-pressed'),n:JSON.parse(localStorage.getItem('anyas_saved_hadeeth')||'[]').length});})()");
        js(a, "window.goToPage('saved');window.scrollTo(0,0);");
        Thread.sleep(1500);
        js(a, "(function(){var t=document.querySelector('#savedTabs [data-sv=hadith]');if(t)t.click();})()");
        Thread.sleep(1200); shot(c, "wv-24-saved-hadith-populated.png");
        String inList = jsRet(a, "(function(){return JSON.stringify({cards:document.querySelectorAll('#savedList .sv-card').length,tabs:document.getElementById('savedTabs').innerText});})()");
        js(a, "(function(){var b=document.querySelector('#savedList [data-sa=del]');if(b)b.click();})()");
        Thread.sleep(1000); shot(c, "wv-25-saved-after-remove.png");
        String afterDel = jsRet(a, "(function(){var b=document.querySelector('[data-save-daily=hadith]');return JSON.stringify({cards:document.querySelectorAll('#savedList .sv-card').length,stored:JSON.parse(localStorage.getItem('anyas_saved_hadeeth')||'[]').length,tabs:document.getElementById('savedTabs').innerText});})()");
        note(c, "wv-saved-flow.txt", "before=" + before + "\nafterSave=" + afterSave + "\ninList=" + inList + "\nafterRemove=" + afterDel);
        js(a, "window.goToPage('tasks');window.scrollTo(0,0);");
        Thread.sleep(1800);
        js(a, "(function(){var r=document.querySelector('#ywTravel .yw-tr-row');if(r){r.scrollIntoView({block:'center'});window.__trTitle=r.textContent;r.click();}})()");
        Thread.sleep(2500); shot(c, "wv-26-travel-entry-open.png");
        note(c, "wv-travel-open.txt", jsRet(a, "(function(){var pg=document.querySelector('.page.active');return JSON.stringify({clicked:window.__trTitle,page:pg&&pg.id,head:pg&&pg.innerText.slice(0,160)});})()"));
        js(a, "window.goToPage('settings');window.scrollTo(0,0);");
        Thread.sleep(1500);
        String lv0 = jsRet(a, "(function(){return JSON.stringify({vol:localStorage.getItem('anyas_adhanVolume'),slider:(document.getElementById('adhanVolume')||{}).value,lvl:localStorage.getItem('anyas_reminderLevel')});})()");
        js(a, "(function(){document.querySelectorAll('#page-settings .settings-section-toggle').forEach(function(t){if(t.getAttribute('aria-expanded')!=='true')t.click();});var b=document.querySelector('[data-rlevel=mid]');if(b){b.scrollIntoView({block:'center'});b.click();}})()");
        Thread.sleep(1200); shot(c, "wv-27-reminder-level-mid.png");
        js(a, "location.reload();");
        Thread.sleep(6000);
        js(a, "(function(){var h=document.getElementById('welcomeStart')||document.querySelector('[data-welcome-start],.welcome-start');if(h)h.click();window.goToPage('settings');})()");
        Thread.sleep(1500);
        js(a, "(function(){document.querySelectorAll('#page-settings .settings-section-toggle').forEach(function(t){if(t.getAttribute('aria-expanded')!=='true')t.click();});var b=document.querySelector('[data-rlevel=mid]');if(b)b.scrollIntoView({block:'center'});})()");
        Thread.sleep(1200); shot(c, "wv-28-reminder-level-after-reload.png");
        String lv1 = jsRet(a, "(function(){var m=document.querySelector('[data-rlevel=mid]');return JSON.stringify({vol:localStorage.getItem('anyas_adhanVolume'),slider:(document.getElementById('adhanVolume')||{}).value,lvl:localStorage.getItem('anyas_reminderLevel'),midChecked:m&&m.getAttribute('aria-checked'),eff:typeof window.anyasReminderVolume==='function'?window.anyasReminderVolume():null});})()");
        note(c, "wv-reminder-persist.txt", "beforePick=" + lv0 + "\nafterPickAndReload=" + lv1);
        // corrected after-adhan dua sheet
        js(a, "window.goToPage('tasks');window.scrollTo(0,0);");
        Thread.sleep(2000);
        js(a, "(function(){var b=document.querySelector('[data-adhan-dua]');if(b){b.scrollIntoView({block:'center'});b.click();}})()");
        Thread.sleep(1500); shot(c, "wv-32-after-adhan-dua-fixed.png");
        note(c, "wv-dua-sheet-fixed.txt", jsRet(a, "(function(){var w=document.getElementById('ywSheet');return JSON.stringify({sheet:!!w,small:w&&w.querySelector('small')?w.querySelector('small').textContent:null,head:w?w.innerText.slice(0,80):null});})()"));
        js(a, "(function(){var w=document.getElementById('ywSheet');if(w)w.remove();})()");
        js(a, "window.goToPage('more');");
        Thread.sleep(1000);
        js(a, "(function(){var b=document.querySelector('[data-more-go=\"radio\"]');if(b)b.click();})()");
        Thread.sleep(2000); shot(c, "wv-13-radio.png");
        js(a, "(function(){var b=document.querySelector('.rd-row[data-slug=\"mix\"] button');if(b)b.click();})()");
        for (int i = 0; i < 20; i++) { Thread.sleep(2000); String r = jsRet(a, "(function(){var x=document.getElementById('radioAudio');return String(!x.paused&&x.currentTime>1);})()"); if (r != null && r.contains("true")) break; }
        js(a, "window.scrollBy(0,600);document.querySelectorAll('.page.active').forEach(function(e){e.scrollTop+=600;})");
        Thread.sleep(800); shot(c, "wv-14-radio-playing.png");
        note(c, "wv-radio-state-playing.txt", jsRet(a, "(function(){var a=document.getElementById('radioAudio');var r=document.querySelector('.rd-row[data-slug=\"mix\"]');return JSON.stringify({t:a.currentTime,paused:a.paused,err:a.error&&a.error.code,src:a.getAttribute('src'),state:r.querySelector('.rd-state').textContent,btn:r.querySelector('button').textContent});})()"));
        try {
            java.io.InputStream in = new android.os.ParcelFileDescriptor.AutoCloseInputStream(inst.getUiAutomation().executeShellCommand("dumpsys notification --noredact"));
            java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream(); byte[] buf = new byte[8192]; int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            String all = bo.toString("UTF-8"); StringBuilder sb = new StringBuilder();
            for (String ln : all.split("\n")) if (ln.contains("com.anyas.app.widgettest") || ln.contains("android.title") || ln.contains("android.text")) sb.append(ln.trim()).append("\n");
            File d = new File(c.getExternalFilesDir(null), "render"); d.mkdirs();
            try (FileOutputStream o = new FileOutputStream(new File(d, "wv-notif.txt"))) { o.write(sb.toString().getBytes("UTF-8")); }
        } catch (Exception e) { /* diagnostic only */ }
        inst.getUiAutomation().executeShellCommand("cmd statusbar expand-notifications").close();
        Thread.sleep(2500); shot(c, "wv-15-radio-shade.png");
        inst.getUiAutomation().executeShellCommand("cmd statusbar collapse").close();
        Thread.sleep(800);
        js(a, "(function(){var b=document.querySelector('.rd-row[data-slug=\"mix\"] button');if(b)b.click();})()");
        Thread.sleep(1500);
        note(c, "wv-radio-state-stopped.txt", jsRet(a, "(function(){var a=document.getElementById('radioAudio');var r=document.querySelector('.rd-row[data-slug=\"mix\"]');return JSON.stringify({t:a.currentTime,paused:a.paused,err:a.error&&a.error.code,src:a.getAttribute('src'),state:r.querySelector('.rd-state').textContent,btn:r.querySelector('button').textContent});})()"));
        // card-level checks: real notification PendingIntents (same method as MediaEndToEndTest), no screen taps
        StringBuilder log = new StringBuilder();
        try {
            js(a, "window.goToPage('more');"); Thread.sleep(500);
            js(a, "(function(){var b=document.querySelector('[data-more-go=\"radio\"]');if(b)b.click();})()"); Thread.sleep(800);
            playMix(a); log.append("A play: ").append(radioState(a)).append("\n");
            tapCard(c, rid(c, "mcPlay")); Thread.sleep(2500); log.append("B card pause: ").append(radioState(a)).append("\n");
            tapCard(c, rid(c, "mcPlay")); Thread.sleep(6000); log.append("C card play again: ").append(radioState(a)).append("\n");
            tapCard(c, rid(c, "mcClose")); Thread.sleep(2500); log.append("D card X: ").append(radioState(a)).append(" cardStillThere=").append(findCard(c) != null).append("\n");
            Thread.sleep(4000); log.append("E 4s after X: ").append(radioState(a)).append("\n");
            playMix(a);
            js(a, "document.getElementById('radioAudio').dispatchEvent(new Event('error'))"); Thread.sleep(300);
            log.append("F retry pending: ").append(radioState(a)).append("\n");
            tapCard(c, rid(c, "mcClose")); Thread.sleep(5000); log.append("G card X in retry window, 5s later: ").append(radioState(a)).append("\n");
            playMix(a);
            js(a, "document.getElementById('radioAudio').dispatchEvent(new Event('error'))"); Thread.sleep(300);
            js(a, "window.goToPage('home');"); Thread.sleep(5000); log.append("H left page during retry, 5s later: ").append(radioState(a)).append("\n");
        } catch (Throwable e) { log.append("EXC ").append(e).append("\n"); }
        note(c, "wv-radio-card.txt", log.toString());
        a.finish();
    }
}
