package com.anyas.app;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * تلاوة آية اليوم.
 *
 * لا يُضمَّن أي تسجيل في التطبيق: عند اختيار قارئ تُنزَّل تلاوة الآيات القادمة مرة واحدة إلى
 * مساحة التطبيق الخاصة، ثم يقرأ الإشعار الملف المحلي. الملفات تُنظَّف تلقائيًا: يُحتفظ فقط
 * بما تحتاجه الأيام الثلاثون القادمة وبقارئ واحد، فلا تتراكم.
 */
final class DailyAyahAudio {
    private static final String DIR = "daily_ayah_audio";
    private static final String MARKER = "dl:";
    private static final int MAX_FILES = 40;
    private static final int MAX_BYTES = 6 * 1024 * 1024;

    private static ExecutorService pool;
    private static volatile String running;

    private DailyAyahAudio() { }

    static boolean isLocal(String soundFile) {
        return soundFile != null && soundFile.startsWith(MARKER);
    }

    /** الملف المحلي للآية إن كان منزَّلًا وجاهزًا، وإلا null. */
    static File fileFor(Context context, String reciter, int global) {
        if (context == null || reciter == null || reciter.isEmpty() || global <= 0) return null;
        File file = new File(new File(new File(context.getFilesDir(), DIR), safe(reciter)), global + ".mp3");
        return file.isFile() && file.length() > 1000 ? file : null;
    }

    /** بصمة تُخزَّن في التذكير وتُقرأ عند التشغيل: dl:القارئ/رقم الآية.mp3 */
    static String markerFor(Context context, String reciter, int global) {
        File file = fileFor(context, reciter, global);
        return file == null ? "" : MARKER + safe(reciter) + "/" + global + ".mp3";
    }

    static File resolve(Context context, String marker) {
        if (context == null || !isLocal(marker)) return null;
        String rest = marker.substring(MARKER.length());
        int slash = rest.indexOf('/');
        if (slash <= 0) return null;
        String reciter = rest.substring(0, slash);
        String name = rest.substring(slash + 1);
        if (!name.matches("[0-9]{1,4}\\.mp3")) return null;
        File file = new File(new File(new File(context.getFilesDir(), DIR), safe(reciter)), name);
        return file.isFile() && file.length() > 1000 ? file : null;
    }

    private static String safe(String value) {
        return value == null ? "" : value.replaceAll("[^A-Za-z0-9._-]", "");
    }

    /**
     * يُستدعى بعد كل مزامنة إعدادات: ينزّل ما ينقص من تلاوات الأيام القادمة في الخلفية،
     * ويحذف ما لم يبقَ مطلوبًا. الفشل صامت: الإشعار يعود لصوت النظام.
     */
    static void sync(Context context, JSONObject data) {
        if (context == null || data == null) return;
        final Context app = context.getApplicationContext();
        JSONObject reciter = data.optJSONObject("dailyAyahReciter");
        final String reciterId = reciter == null ? "" : reciter.optString("id", "");
        final int bitrate = reciter == null ? 128 : reciter.optInt("bitrate", 128);
        final boolean wifiOnly = data.optBoolean("dailyAyahWifiOnly", true);
        final Set<Integer> needed = new HashSet<>();
        JSONArray days = data.optJSONArray("dailyAyahs");
        if (days != null) {
            for (int i = 0; i < days.length(); i++) {
                JSONObject item = days.optJSONObject(i);
                int global = item == null ? 0 : item.optInt("g", 0);
                if (global > 0 && global <= 6236) needed.add(global);
            }
        }
        prune(app, reciterId, needed);
        if (reciterId.isEmpty() || needed.isEmpty()) return;
        final String key = reciterId + "@" + bitrate + "#" + needed.size();
        if (key.equals(running)) return;
        running = key;
        executor().execute(() -> {
            try {
                if (wifiOnly && !onWifi(app)) return;
                for (Integer global : new ArrayList<>(needed)) {
                    if (fileFor(app, reciterId, global) != null) continue;
                    download(app, reciterId, bitrate, global);
                }
            } finally {
                running = null;
            }
        });
    }

    private static synchronized ExecutorService executor() {
        if (pool == null) pool = Executors.newSingleThreadExecutor();
        return pool;
    }

    private static boolean onWifi(Context context) {
        try {
            ConnectivityManager manager = (ConnectivityManager) context.getSystemService(Context.CONNECTIVITY_SERVICE);
            if (manager == null) return false;
            NetworkCapabilities caps = manager.getNetworkCapabilities(manager.getActiveNetwork());
            return caps != null && caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI);
        } catch (Exception ignored) {
            return false;
        }
    }

    private static void download(Context context, String reciter, int bitrate, int global) {
        File dir = new File(new File(context.getFilesDir(), DIR), safe(reciter));
        if (!dir.isDirectory() && !dir.mkdirs()) return;
        File target = new File(dir, global + ".mp3");
        File temp = new File(dir, global + ".part");
        HttpURLConnection connection = null;
        try {
            URL url = new URL(String.format(Locale.US,
                    "https://cdn.islamic.network/quran/audio/%d/%s/%d.mp3", bitrate, reciter, global));
            connection = (HttpURLConnection) url.openConnection();
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(30000);
            connection.setInstanceFollowRedirects(true);
            if (connection.getResponseCode() != 200) return;
            try (InputStream in = connection.getInputStream(); FileOutputStream out = new FileOutputStream(temp)) {
                byte[] buffer = new byte[16384];
                int read;
                int total = 0;
                while ((read = in.read(buffer)) > 0) {
                    out.write(buffer, 0, read);
                    total += read;
                    if (total > MAX_BYTES) break;
                }
                out.flush();
            }
            if (temp.length() > 1000) {
                if (target.exists()) target.delete();
                if (!temp.renameTo(target)) temp.delete();
            }
        } catch (Exception ignored) {
        } finally {
            if (connection != null) {
                try { connection.disconnect(); } catch (Exception ignored) { }
            }
            if (temp.exists()) temp.delete();
        }
    }

    /** يحذف كل قارئ آخر، ويحتفظ فقط بملفات الأيام المطلوبة للقارئ الحالي. */
    private static void prune(Context context, String keepReciter, Set<Integer> needed) {
        File root = new File(context.getFilesDir(), DIR);
        File[] dirs = root.listFiles();
        if (dirs == null) return;
        String keep = safe(keepReciter);
        for (File dir : dirs) {
            if (!dir.isDirectory()) {
                dir.delete();
                continue;
            }
            if (!dir.getName().equals(keep) || keep.isEmpty()) {
                deleteTree(dir);
                continue;
            }
            File[] files = dir.listFiles();
            if (files == null) continue;
            int kept = 0;
            for (File file : files) {
                String name = file.getName();
                boolean keepFile = false;
                if (kept < MAX_FILES && name.endsWith(".mp3")) {
                    try {
                        keepFile = needed.contains(Integer.parseInt(name.substring(0, name.length() - 4)));
                    } catch (Exception ignored) { }
                }
                if (keepFile) kept++;
                else file.delete();
            }
        }
    }

    private static void deleteTree(File file) {
        File[] children = file.listFiles();
        if (children != null) for (File child : children) deleteTree(child);
        file.delete();
    }
}
