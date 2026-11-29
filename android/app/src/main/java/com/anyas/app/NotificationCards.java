package com.anyas.app;

import android.content.Context;
import android.widget.RemoteViews;
import org.json.JSONObject;

/** Builds the collapsed and expanded content of reminder notifications (shown inside Android's own notification frame). */
final class NotificationCards {
    private static final String[] ORDER = {"Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"};
    private static final String[] NAMES = {"الفجر", "الظهر", "العصر", "المغرب", "العشاء"};

    private NotificationCards() { }

    static RemoteViews[] build(Context context, String id, String title, String body) {
        int key = id != null && id.startsWith("prayer_") ? indexOf(id.substring(7)) : -1;
        RemoteViews collapsed;
        RemoteViews expanded;
        if (key >= 0) {
            String time = "";
            String nextLabel = "";
            String city = "";
            try {
                JSONObject root = new JSONObject(context.getSharedPreferences(ReminderScheduler.PREFS, Context.MODE_PRIVATE).getString("settings", "{}"));
                city = root.optString("city", "");
                JSONObject prayers = root.optJSONObject("prayers");
                if (prayers != null) {
                    time = shortTime(prayers.optString(ORDER[key], ""));
                    int next = (key + 1) % ORDER.length;
                    String nextTime = shortTime(prayers.optString(ORDER[next], ""));
                    if (!nextTime.isEmpty()) nextLabel = "بعدها: " + NAMES[next] + (next == 0 ? " غدًا " : " ") + nextTime;
                }
            } catch (Exception ignored) { }
            collapsed = new RemoteViews(context.getPackageName(), R.layout.notif_prayer_collapsed);
            expanded = new RemoteViews(context.getPackageName(), R.layout.notif_prayer_expanded);
            for (RemoteViews views : new RemoteViews[]{collapsed, expanded}) {
                views.setTextViewText(R.id.notifTitle, "صلاة " + NAMES[key]);
                views.setTextViewText(R.id.notifSub, body);
                if (time.isEmpty()) views.setViewVisibility(R.id.notifTime, android.view.View.GONE);
                else views.setTextViewText(R.id.notifTime, time);
            }
            expanded.setTextViewText(R.id.notifNextLabel, nextLabel);
            expanded.setTextViewText(R.id.notifCity, city);
        } else {
            collapsed = new RemoteViews(context.getPackageName(), R.layout.notif_card_collapsed);
            expanded = new RemoteViews(context.getPackageName(), R.layout.notif_card_expanded);
            for (RemoteViews views : new RemoteViews[]{collapsed, expanded}) {
                views.setTextViewText(R.id.notifTitle, title);
                views.setTextViewText(R.id.notifSub, body);
            }
        }
        return new RemoteViews[]{collapsed, expanded};
    }

    private static int indexOf(String key) {
        for (int i = 0; i < ORDER.length; i++) if (ORDER[i].equals(key)) return i;
        return -1;
    }

    private static String shortTime(String value) {
        if (value == null || value.length() < 5) return "";
        return value.substring(0, 5).replace('0', '٠').replace('1', '١').replace('2', '٢').replace('3', '٣').replace('4', '٤').replace('5', '٥').replace('6', '٦').replace('7', '٧').replace('8', '٨').replace('9', '٩');
    }
}
