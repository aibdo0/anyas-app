package com.anyas.app;

import android.content.Context;
import android.webkit.WebResourceResponse;
import androidx.webkit.WebViewAssetLoader;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * صوت الأذان المخصص.
 *
 * الملف الذي يختاره المستخدم من منتقي الملفات يُنسخ إلى مساحة التطبيق الخاصة
 * (custom_adhan/adhanAudio.mp3 مثلًا)، لأن content:// الذي يمنحه المنتقي يموت بعد
 * إعادة التشغيل. من هناك يقرأه مشغّل الأذان المحلي، وتعرضه الواجهة عبر
 * https://appassets.androidplatform.net/local/&lt;الملف&gt; لتشتغل المعاينة أيضًا.
 */
final class CustomAdhan {
    private static final String DIR = "custom_adhan";
    private static final String MARKER = "custom:";
    private static final long MAX_BYTES = 15L * 1024L * 1024L;

    private CustomAdhan() { }

    static File dir(Context context) {
        if (context == null) return null;
        File dir = new File(context.getFilesDir(), DIR);
        if (dir.isDirectory()) return dir;
        return dir.mkdirs() ? dir : null;
    }

    /** "custom:normal" أو "custom:fajr" إلى اسم الموضع، وإلا نص فارغ. */
    static String slotOf(String marker) {
        if (marker == null || !marker.startsWith(MARKER)) return "";
        String slot = marker.substring(MARKER.length()).replaceAll("[^A-Za-z0-9_-]", "");
        return "normal".equals(slot) || "fajr".equals(slot) ? slot : "";
    }

    static File fileFor(Context context, String slot) {
        File dir = dir(context);
        if (dir == null || slot == null || slot.isEmpty()) return null;
        File[] files = dir.listFiles();
        if (files == null) return null;
        for (File file : files) {
            if (!file.isFile() || file.length() <= 1000) continue;
            if (file.getName().startsWith(slot + ".")) return file;
        }
        return null;
    }

    static File fileForMarker(Context context, String marker) {
        return fileFor(context, slotOf(marker));
    }

    static synchronized String save(Context context, String slot, byte[] data, String fileName) {
        File dir = dir(context);
        if (dir == null) return "no_dir";
        if (data == null || data.length <= 1000) return "empty";
        if (data.length > MAX_BYTES) return "too_large";
        clear(context, slot);
        File target = new File(dir, slot + extension(fileName));
        FileOutputStream out = null;
        try {
            out = new FileOutputStream(target);
            out.write(data);
            out.flush();
            return "ok";
        } catch (Exception error) {
            target.delete();
            return "write_failed";
        } finally {
            if (out != null) try { out.close(); } catch (Exception ignored) { }
        }
    }

    static synchronized boolean clear(Context context, String slot) {
        File dir = dir(context);
        if (dir == null || slot == null || slot.isEmpty()) return false;
        File[] files = dir.listFiles();
        if (files == null) return false;
        boolean removed = false;
        for (File file : files) {
            if (file.getName().startsWith(slot + ".")) removed |= file.delete();
        }
        return removed;
    }

    private static String extension(String fileName) {
        String lower = fileName == null ? "" : fileName.toLowerCase(Locale.US);
        int dot = lower.lastIndexOf('.');
        String ext = dot < 0 ? "" : lower.substring(dot);
        switch (ext) {
            case ".mp3": case ".m4a": case ".aac": case ".wav": case ".ogg": case ".opus": case ".3gp":
                return ext;
            default:
                return ".mp3";
        }
    }

    /** يخدم ملفات الصوت المخصصة للواجهة من /local/… بنفس مضيف WebViewAssetLoader. */
    static final class Handler implements WebViewAssetLoader.PathHandler {
        private final Context context;

        Handler(Context context) {
            this.context = context.getApplicationContext();
        }

        @Override public WebResourceResponse handle(String path) {
            File dir = dir(context);
            String name = path == null ? "" : path.replaceAll("[^A-Za-z0-9._-]", "");
            if (dir == null || name.isEmpty() || name.contains("..")) return null;
            File file = new File(dir, name);
            if (!file.isFile() || file.length() <= 1000) return null;
            try {
                WebResourceResponse response = new WebResourceResponse(mime(name), null, new FileInputStream(file));
                response.setStatusCodeAndReasonPhrase(200, "OK");
                Map<String, String> headers = new HashMap<>();
                headers.put("Cache-Control", "no-store");
                response.setResponseHeaders(headers);
                return response;
            } catch (Exception error) {
                return null;
            }
        }

        private static String mime(String name) {
            String lower = name.toLowerCase(Locale.US);
            if (lower.endsWith(".m4a") || lower.endsWith(".aac")) return "audio/mp4";
            if (lower.endsWith(".wav")) return "audio/wav";
            if (lower.endsWith(".ogg") || lower.endsWith(".opus")) return "audio/ogg";
            return "audio/mpeg";
        }
    }
}
