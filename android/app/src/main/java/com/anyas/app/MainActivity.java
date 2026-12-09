package com.anyas.app;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.ContentValues;
import android.content.Intent;
import android.provider.MediaStore;
import java.io.OutputStream;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.Message;
import android.os.PowerManager;
import android.provider.Settings;
import android.view.View;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;
import android.util.Base64;
import java.io.File;
import java.io.FileOutputStream;
import org.json.JSONObject;

public class MainActivity extends Activity {
    static volatile boolean appInForeground = false;
    static final String HOST = "appassets.androidplatform.net";
    private static final int REQ_FILE_CHOOSER = 45;
    private android.webkit.ValueCallback<Uri[]> filePathCallback;
    WebView web;
    ImageView splashView;
    WebViewAssetLoader assetLoader;
    GeolocationPermissions.Callback geoCallback;
    String geoOrigin;
    String pendingShortcutPage;
    int pendingVerseSurah;
    int pendingVerseAyah;
    String pendingInvite;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        pendingShortcutPage = shortcutPage(getIntent());
        pendingVerseSurah = versePart(getIntent(), "anyas_surah");
        pendingVerseAyah = versePart(getIntent(), "anyas_ayah");
        pendingInvite = inviteFragment(getIntent());
        Handler mainHandler = new Handler(Looper.getMainLooper());
        final boolean[] pendingOpened = { false };
        Runnable openPending = () -> {
            if (pendingOpened[0]) return;
            pendingOpened[0] = true;
            openPendingShortcut();
            openPendingInvite();
        };
        assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .addPathHandler("/local/", new CustomAdhan.Handler(this))
                .build();
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setGeolocationEnabled(true);
        s.setAllowFileAccess(false);
        // content:// مطلوب لمنتقي الملفات (صوت الأذان المخصص)؛ ملفات file:// تبقى ممنوعة.
        s.setAllowContentAccess(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setSupportMultipleWindows(true);
        web.addJavascriptInterface(new NativeBridge(), "AnyasAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView view, String url) {
                mainHandler.post(openPending);
                mainHandler.postDelayed(MainActivity.this::hideSplash, 150);
                mainHandler.postDelayed(MainActivity.this::applyStatusBarInset, 60);
            }
            @Override public android.webkit.WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("https".equals(uri.getScheme()) && HOST.equals(uri.getHost()) && uri.getPath().startsWith("/assets/")) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception ignored) { }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
                WebView popup = new WebView(MainActivity.this);
                popup.setWebViewClient(new WebViewClient() {
                    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                        Uri uri = request.getUrl();
                        if ("https".equals(uri.getScheme()) && HOST.equals(uri.getHost()) && uri.getPath().startsWith("/assets/")) web.loadUrl(uri.toString());
                        else try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception ignored) { }
                        v.destroy();
                        return true;
                    }
                });
                WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
                transport.setWebView(popup);
                resultMsg.sendToTarget();
                return true;
            }
            // منتقي الملفات داخل WebView: بدونه لا يفتح زر «تغيير الصوت» شيئًا أبدًا.
            @Override public boolean onShowFileChooser(WebView view, android.webkit.ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) { filePathCallback.onReceiveValue(null); }
                filePathCallback = callback;
                try {
                    Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
                    pick.addCategory(Intent.CATEGORY_OPENABLE);
                    pick.setType("audio/*");
                    pick.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"audio/*", "application/ogg"});
                    startActivityForResult(Intent.createChooser(pick, "اختر ملف الصوت"), REQ_FILE_CHOOSER);
                    return true;
                } catch (Exception error) {
                    filePathCallback = null;
                    return false;
                }
            }
            @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                if (!origin.startsWith("https://" + HOST)) { callback.invoke(origin, false, false); return; }
                if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                    callback.invoke(origin, true, false);
                } else {
                    geoOrigin = origin; geoCallback = callback;
                    requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, 42);
                }
            }
        });
        FrameLayout root = new FrameLayout(this);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        if (state == null) {
            // الشاشة الافتتاحية: صورة فوق الواجهة حتى تنتهي الصفحة من التحميل (150 مللي ثانية بعدها)، وبحدّ أقصى ثلاث ثوانٍ.
            splashView = new ImageView(this);
            splashView.setImageResource(R.drawable.splash_art);
            splashView.setScaleType(ImageView.ScaleType.CENTER_CROP);
            root.addView(splashView, new FrameLayout.LayoutParams(-1, -1));
            mainHandler.postDelayed(this::hideSplash, 3000);
        }
        setContentView(root);
        if (state == null) web.loadUrl("https://" + HOST + "/assets/index.html");
        else web.restoreState(state);
        mainHandler.postDelayed(openPending, 2500);
    }

    // يُمرّر ارتفاع شريط الحالة إلى الواجهة فقط إن كانت الواجهة مرسومة تحته،
    // فتبدأ كل صفحة أسفل الشريط ولا يُقصّ أول سطر فيها. إن كانت الواجهة أسفل الشريط أصلًا تبقى القيمة صفرًا.
    private void applyStatusBarInset() {
        if (web == null) return;
        try {
            int[] location = new int[2];
            web.getLocationOnScreen(location);
            int pad = Math.max(0, statusBarHeightPx() - location[1]);
            web.evaluateJavascript("(function(){document.documentElement.style.setProperty('--safe-top','" + pad + "px');})()", null);
        } catch (Exception ignored) { }
    }

    private int statusBarHeightPx() {
        try {
            int id = getResources().getIdentifier("status_bar_height", "dimen", "android");
            if (id > 0) return getResources().getDimensionPixelSize(id);
        } catch (Exception ignored) { }
        try {
            if (Build.VERSION.SDK_INT >= 23) {
                android.view.WindowInsets insets = getWindow().getDecorView().getRootWindowInsets();
                if (insets != null) return insets.getSystemWindowInsetTop();
            }
        } catch (Exception ignored) { }
        return 0;
    }

    private void hideSplash() {
        final ImageView v = splashView;
        if (v == null) return;
        splashView = null;
        v.animate().alpha(0f).setDuration(250).withEndAction(() -> { if (v.getParent() instanceof android.view.ViewGroup) ((android.view.ViewGroup) v.getParent()).removeView(v); }).start();
    }

    private String shortcutPage(Intent intent) {
        if (intent == null) return null;
        String page = intent.getStringExtra("anyas_page");
        return "qibla".equals(page) || "tasbeeh".equals(page) || "azkar".equals(page) || "tasks".equals(page) || "quran".equals(page) || "home".equals(page) ? page : null;
    }

    // رقم سورة/آية صالح فقط داخل حدود المصحف، وأي قيمة أخرى تُهمل.
    private static int versePart(Intent intent, String key) {
        if (intent == null) return 0;
        int value = intent.getIntExtra(key, 0);
        return value > 0 && value <= 7000 ? value : 0;
    }

    private void openPendingShortcut() {
        if (web == null || pendingShortcutPage == null) return;
        final String page = pendingShortcutPage;
        final int surah = pendingVerseSurah;
        final int ayah = pendingVerseAyah;
        pendingShortcutPage = null;
        pendingVerseSurah = 0;
        pendingVerseAyah = 0;
        final String js = surah > 0 && ayah > 0
                ? "if (window.anyasQuranOpenVerse) window.anyasQuranOpenVerse(" + surah + "," + ayah + "); else if (window.goToPage) window.goToPage('quran');"
                : "if (window.goToPage) window.goToPage('" + page + "');";
        web.postDelayed(() -> web.evaluateJavascript(js, null), 120);
    }

    // رابط دعوة ختمة: https://anyasapp.github.io/c/#k=30&s=2026-12-01&n=... ؛ نمرّر الجزء بعد # فقط وبعد تنقية الحروف.
    private static String inviteFragment(Intent intent) {
        try {
            Uri uri = intent == null ? null : intent.getData();
            if (uri == null || !"anyasapp.github.io".equals(uri.getHost()) || uri.getPath() == null || !uri.getPath().startsWith("/c")) return null;
            String f = uri.getEncodedFragment();
            if (f == null || f.length() > 200 || !f.matches("[A-Za-z0-9%=&_.\\-]+")) return null;
            return f;
        } catch (Exception e) { return null; }
    }

    private void openPendingInvite() {
        if (web == null || pendingInvite == null) return;
        final String frag = pendingInvite;
        pendingInvite = null;
        web.postDelayed(() -> web.evaluateJavascript("if (window.anyasHandleInvite) window.anyasHandleInvite('#" + frag + "');", null), 900);
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        pendingShortcutPage = shortcutPage(intent);
        pendingVerseSurah = versePart(intent, "anyas_surah");
        pendingVerseAyah = versePart(intent, "anyas_ayah");
        pendingInvite = inviteFragment(intent);
        if (web != null && web.getUrl() != null) { openPendingShortcut(); openPendingInvite(); }
    }

    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        if (requestCode == 42 && geoCallback != null) {
            boolean allowed = false;
            for (int r : results) if (r == PackageManager.PERMISSION_GRANTED) allowed = true;
            geoCallback.invoke(geoOrigin, allowed, false); geoCallback = null; geoOrigin = null;
        }
        if (requestCode == 43) {
            boolean granted = aboutPermissionGranted("notifications");
            if (granted) ReminderScheduler.scheduleSaved(this);
            reportAboutPermission("notifications", granted);
        }
        if (requestCode == 44) reportAboutPermission("location", aboutPermissionGranted("location"));
    }
    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_FILE_CHOOSER) {
            android.webkit.ValueCallback<Uri[]> callback = filePathCallback;
            filePathCallback = null;
            if (callback != null) callback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override protected void onSaveInstanceState(Bundle out) { web.saveState(out); super.onSaveInstanceState(out); }
    @Override protected void onPause() { appInForeground = false; super.onPause(); }
    @Override protected void onResume() {
        super.onResume();
        appInForeground = true;
        if (web != null) web.post(() -> web.evaluateJavascript("if (window.anyasNotificationInboxRefresh) window.anyasNotificationInboxRefresh();", null));
        if (web != null) web.postDelayed(this::applyStatusBarInset, 120);
    }
    @Override public void onBackPressed() { if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed(); }

    private boolean aboutPermissionGranted(String kind) {
        if ("location".equals(kind)) {
            return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                    || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
        }
        if ("notifications".equals(kind)) {
            if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return false;
            if (Build.VERSION.SDK_INT >= 24) {
                NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                return manager != null && manager.areNotificationsEnabled();
            }
            return true;
        }
        return false;
    }

    private void reportAboutPermission(String kind, boolean granted) {
        if (web == null) return;
        String script = "if (window.anyasAboutPermissionResult) { window.anyasAboutPermissionResult('" + kind + "', " + granted + "); }";
        web.post(() -> web.evaluateJavascript(script, null));
    }

    public class NativeBridge {
        // مشاركة نص عادي عبر قائمة المشاركة في أندرويد.
        @JavascriptInterface public void shareText(String text, String title) {
            try {
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType("text/plain");
                send.putExtra(Intent.EXTRA_TEXT, text == null ? "" : text);
                Intent chooser = Intent.createChooser(send, title == null ? "مشاركة" : title);
                runOnUiThread(() -> startActivity(chooser));
            } catch (Exception ignored) { /* فشل المشاركة لا يوقف التطبيق */ }
        }
        // الإذاعة: تشغيل في الخلفية عبر خدمة أمامية، وإيقافها.
        @JavascriptInterface public void startRadio(String url, String title) {
            try {
                Intent service = new Intent(MainActivity.this, RadioService.class);
                service.setAction(RadioService.ACTION_START);
                service.putExtra("url", url == null ? "" : url);
                service.putExtra("title", title == null ? "" : title);
                if (Build.VERSION.SDK_INT >= 26) startForegroundService(service); else startService(service);
            } catch (Exception ignored) { }
        }
        @JavascriptInterface public void stopRadio() {
            try {
                Intent service = new Intent(MainActivity.this, RadioService.class);
                service.setAction(RadioService.ACTION_STOP);
                startService(service);
            } catch (Exception ignored) { }
        }
        @JavascriptInterface public boolean isRadioPlaying() { return RadioService.isPlaying(); }
        // مشاركة صورة PNG (base64) عبر قائمة المشاركة في أندرويد.
        @JavascriptInterface public void shareImage(String base64Png, String title) {
            try {
                byte[] bytes = Base64.decode(base64Png, Base64.DEFAULT);
                File dir = new File(getCacheDir(), "shared");
                if (!dir.exists() && !dir.mkdirs()) return;
                File file = new File(dir, "anyas-share.png");
                try (FileOutputStream out = new FileOutputStream(file)) { out.write(bytes); }
                Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".fileprovider", file);
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType("image/png");
                send.putExtra(Intent.EXTRA_STREAM, uri);
                send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                Intent chooser = Intent.createChooser(send, title == null ? "مشاركة" : title);
                runOnUiThread(() -> startActivity(chooser));
            } catch (Exception ignored) { /* فشل المشاركة لا يوقف التطبيق */ }
        }
        // حفظ صورة PNG في معرض الصور (Pictures/Anyas). أندرويد 10 فأعلى بدون صلاحية. يرجع "ok" عند النجاح فقط.
        @JavascriptInterface public String saveImage(String base64Png, String fileName) {
            try {
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return "unsupported";
                byte[] bytes = Base64.decode(base64Png, Base64.DEFAULT);
                String name = (fileName == null || fileName.isEmpty() ? "anyas" : fileName.replaceAll("[^A-Za-z0-9._-]", "_"));
                if (!name.toLowerCase().endsWith(".png")) name += ".png";
                ContentValues values = new ContentValues();
                values.put(MediaStore.Images.Media.DISPLAY_NAME, name);
                values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                values.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Anyas");
                values.put(MediaStore.Images.Media.IS_PENDING, 1);
                android.content.ContentResolver resolver = getContentResolver();
                Uri uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                if (uri == null) return "error";
                try (OutputStream out = resolver.openOutputStream(uri)) {
                    if (out == null) { resolver.delete(uri, null, null); return "error"; }
                    out.write(bytes);
                }
                ContentValues done = new ContentValues();
                done.put(MediaStore.Images.Media.IS_PENDING, 0);
                resolver.update(uri, done, null, null);
                return "ok";
            } catch (Exception e) { return "error"; }
        }
        @JavascriptInterface public String getNotificationHistory() {
            return NotificationHistory.getJson(MainActivity.this);
        }
        // فرق توقيت الهاتف عن UTC بالدقائق عند لحظة معيّنة، ليعرض سجل الإشعارات ساعة الهاتف نفسها.
        @JavascriptInterface public int getTimeZoneOffsetMinutes(long timestamp) {
            long ts = timestamp > 0 ? timestamp : System.currentTimeMillis();
            return java.util.TimeZone.getDefault().getOffset(ts) / 60000;
        }
        @JavascriptInterface public void markNotificationHistoryRead() {
            NotificationHistory.markAllRead(MainActivity.this);
        }
        @JavascriptInterface public void deleteNotificationHistoryItem(String id) {
            NotificationHistory.delete(MainActivity.this, id);
        }
        @JavascriptInterface public void clearNotificationHistory() {
            NotificationHistory.clear(MainActivity.this);
        }
        @JavascriptInterface public void recordNotification(String tag, String title, String body) {
            NotificationHistory.record(MainActivity.this, tag, title, body);
        }
        // هل يستطيع التطبيق جدولة منبّهات دقيقة (مطلوب لتوقيت الأذان على أندرويد 12 فأعلى)؟
        @JavascriptInterface public boolean canScheduleExactAlarms() {
            if (Build.VERSION.SDK_INT < 31) return true;
            android.app.AlarmManager am = (android.app.AlarmManager) getSystemService(ALARM_SERVICE);
            return am != null && am.canScheduleExactAlarms();
        }
        @JavascriptInterface public void openExactAlarmSettings() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getPackageName())));
                } catch (Exception e) { openAboutPermissionSettings(); }
            });
        }
        @JavascriptInterface public boolean hasAboutPermission(String kind) {
            return aboutPermissionGranted(kind);
        }
        @JavascriptInterface public void requestAboutPermission(String kind) {
            runOnUiThread(() -> {
                if ("location".equals(kind)) {
                    if (aboutPermissionGranted(kind)) reportAboutPermission(kind, true);
                    else requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, 44);
                } else if ("notifications".equals(kind)) {
                    if (aboutPermissionGranted(kind)) reportAboutPermission(kind, true);
                    else if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                        requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 43);
                    } else reportAboutPermission(kind, false);
                }
            });
        }
        @JavascriptInterface public void openAboutPermissionSettings() {
            runOnUiThread(() -> {
                Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                intent.setData(Uri.fromParts("package", getPackageName(), null));
                startActivity(intent);
            });
        }
        @JavascriptInterface public String getBatteryOptimizationStatus() {
            if (Build.VERSION.SDK_INT < 23) return "not_supported";
            PowerManager manager = (PowerManager) getSystemService(POWER_SERVICE);
            if (manager == null) return "unknown";
            return manager.isIgnoringBatteryOptimizations(getPackageName()) ? "unrestricted" : "optimized";
        }
        @JavascriptInterface public void openBatteryOptimizationSettings() {
            runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                    intent.setData(Uri.parse("package:" + getPackageName()));
                    startActivity(intent);
                } catch (Exception ignored) {
                    openAboutPermissionSettings();
                }
            });
        }
        @JavascriptInterface public String testNotificationAndSound(String soundFile, double volume) {
            if (!aboutPermissionGranted("notifications")) return "permission_required";
            if (volume <= 0d) return "volume_muted";
            String safeSound;
            if ("adhkar-morning-ahmed-al-nafis.mp3".equals(soundFile)) safeSound = soundFile;
            else if ("adhkar-morning-mishary-alafasy.mp3".equals(soundFile)) safeSound = soundFile;
            else return "invalid_audio";

            ReminderScheduler.createChannels(MainActivity.this);
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                android.app.NotificationChannel channel = manager == null ? null : manager.getNotificationChannel("reminders");
                if (channel == null || channel.getImportance() == NotificationManager.IMPORTANCE_NONE) return "channel_disabled";
            }

            String id = "test-audio-" + System.currentTimeMillis();
            ReminderReceiver.showTestNotification(MainActivity.this, id, "اختبار أنياس", "إذا ظهر هذا التنبيه وسمعت الصوت فالإعدادات تعمل.");
            Intent player = new Intent(MainActivity.this, ReminderPlayerService.class)
                    .putExtra("soundFile", safeSound)
                    .putExtra("title", "اختبار صوت الأذكار")
                    .putExtra("body", "إذا ظهر هذا التنبيه وسمعت الصوت فالإعدادات تعمل.")
                    .putExtra("notificationKey", id)
                    .putExtra("volume", (float) Math.max(0d, Math.min(1d, volume)))
                    .putExtra("testDurationMs", 3000);
            try {
                if (Build.VERSION.SDK_INT >= 26) startForegroundService(player);
                else startService(player);
                return "started";
            } catch (Exception error) {
                return "notification_only";
            }
        }
        // صوت الأذان المخصص: يُنسخ إلى مساحة التطبيق ليعمل بعد إعادة التشغيل، ويقرأه مشغّل الأذان.
        @JavascriptInterface public String saveCustomAdhan(String slot, String base64, String fileName) {
            try {
                if (!"normal".equals(slot) && !"fajr".equals(slot)) return "{\"ok\":false,\"error\":\"slot\"}";
                byte[] data = android.util.Base64.decode(base64 == null ? "" : base64, android.util.Base64.DEFAULT);
                String saved = CustomAdhan.save(MainActivity.this, slot, data, fileName);
                if (!"ok".equals(saved)) return "{\"ok\":false,\"error\":\"" + saved + "\"}";
                java.io.File file = CustomAdhan.fileFor(MainActivity.this, slot);
                if (file == null) return "{\"ok\":false,\"error\":\"missing\"}";
                return "{\"ok\":true,\"file\":\"" + file.getName() + "\",\"bytes\":" + file.length() + "}";
            } catch (Exception error) {
                return "{\"ok\":false,\"error\":\"decode\"}";
            }
        }
        @JavascriptInterface public String customAdhanInfo(String slot) {
            java.io.File file = CustomAdhan.fileFor(MainActivity.this, slot);
            if (file == null) return "{\"exists\":false}";
            return "{\"exists\":true,\"file\":\"" + file.getName() + "\",\"bytes\":" + file.length() + "}";
        }
        @JavascriptInterface public boolean clearCustomAdhan(String slot) {
            return CustomAdhan.clear(MainActivity.this, slot);
        }
        @JavascriptInterface public void syncSettings(String json) {
            runOnUiThread(() -> {
                getSharedPreferences(ReminderScheduler.PREFS, MODE_PRIVATE).edit().putString("settings", json).apply();
                PrayerWidgetProvider.updateAll(MainActivity.this);
                HijriWidgetProvider.updateAll(MainActivity.this);
                try { DailyAyahAudio.sync(MainActivity.this, new JSONObject(json)); } catch (Exception ignored) { }
                boolean anyEnabled = false;
                try {
                    JSONObject root = new JSONObject(json), enabled = root.optJSONObject("enabled");
                    if (root.optBoolean("autoAdhan", false)) anyEnabled = true;
                    if (enabled != null) { java.util.Iterator<String> keys = enabled.keys(); while (keys.hasNext()) if (enabled.optBoolean(keys.next())) anyEnabled = true; }
                } catch (Exception ignored) { }
                if (anyEnabled && Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 43);
                } else ReminderScheduler.scheduleSaved(MainActivity.this);
                requestExactAlarmAccessOnce(json);
            });
        }
    }

    private static boolean exactAlarmAsked = false;

    // Android 12+: الأذان الدقيق يحتاج «المنبّهات والتذكيرات». نفتح شاشة الإذن مرة واحدة فقط لكل تشغيل، وإن رُفض يستمر الأذان بمنبّه غير دقيق قد يتأخر.
    private void requestExactAlarmAccessOnce(String json) {
        try {
            if (exactAlarmAsked || Build.VERSION.SDK_INT < 31) return;
            if (!new JSONObject(json).optBoolean("autoAdhan", false)) return;
            android.app.AlarmManager am = (android.app.AlarmManager) getSystemService(ALARM_SERVICE);
            if (am == null || am.canScheduleExactAlarms()) return;
            exactAlarmAsked = true;
            Intent intent = new Intent(android.provider.Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getPackageName()));
            startActivity(intent);
        } catch (Exception ignored) { }
    }
}
