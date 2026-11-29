package com.anyas.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
import org.json.JSONObject;
import java.util.Calendar;
import java.util.Locale;

/**
 * Tap-to-count tasbeeh widget. The app (web side) owns the real counter. The widget keeps the last synced count
 * plus taps made while the app was closed; the app adds those taps to its own counter next time it is opened.
 */
public class TasbeehWidgetProvider extends AppWidgetProvider {
    static final String PREFS = "anyas_tasbeeh_widget";
    static final String ACTION_TAP = "com.anyas.app.TASBEEH_TAP";
    static final String ACTION_UPDATE = "com.anyas.app.UPDATE_TASBEEH_WIDGET";

    static String today() {
        Calendar c = Calendar.getInstance();
        return String.format(Locale.US, "%04d-%02d-%02d", c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
    }

    static String ar(int n) { return ReadingWidgetProvider.ar(n); }

    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) update(context, manager, id);
    }

    @Override public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (ACTION_TAP.equals(intent.getAction())) {
            SharedPreferences p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            String t = today();
            int taps = t.equals(p.getString("tapDate", "")) ? p.getInt("taps", 0) : 0;
            p.edit().putString("tapDate", t).putString("tapId", p.getString("id", "subhanallah")).putInt("taps", taps + 1).apply();
            updateAll(context);
        } else if (ACTION_UPDATE.equals(intent.getAction())) {
            updateAll(context);
        }
    }

    /** Called by the web side: the selected dhikr and today's real count. */
    static void sync(Context context, String json) {
        try {
            JSONObject o = new JSONObject(json);
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                .putString("syncDate", o.optString("d")).putString("id", o.optString("id", "subhanallah"))
                .putString("label", o.optString("label", "سبحان الله")).putInt("goal", Math.max(1, o.optInt("goal", 100)))
                .putInt("base", Math.max(0, o.optInt("count", 0))).apply();
        } catch (Exception ignored) { }
        updateAll(context);
    }

    /** Called by the web side: returns taps made on the widget and moves them into the synced base. */
    static String consume(Context context) {
        SharedPreferences p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String tapDate = p.getString("tapDate", "");
        int taps = p.getInt("taps", 0);
        String tapId = p.getString("tapId", "");
        if (taps <= 0) return "{\"taps\":0}";
        SharedPreferences.Editor e = p.edit().putInt("taps", 0);
        if (tapDate.equals(p.getString("syncDate", "")) && tapId.equals(p.getString("id", ""))) e.putInt("base", p.getInt("base", 0) + taps);
        e.apply();
        updateAll(context);
        try { return new JSONObject().put("d", tapDate).put("id", tapId).put("taps", taps).toString(); } catch (Exception x) { return "{\"taps\":0}"; }
    }

    static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        for (int id : manager.getAppWidgetIds(new ComponentName(context, TasbeehWidgetProvider.class))) update(context, manager, id);
    }

    static void update(Context context, AppWidgetManager manager, int id) {
        SharedPreferences p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String t = today();
        String dhikrId = p.getString("id", "subhanallah");
        int goal = p.getInt("goal", 100);
        int count = (t.equals(p.getString("syncDate", "")) ? p.getInt("base", 0) : 0)
            + (t.equals(p.getString("tapDate", "")) && dhikrId.equals(p.getString("tapId", "")) ? p.getInt("taps", 0) : 0);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_tasbeeh);
        views.setTextViewText(R.id.tasbeehLabel, p.getString("label", "سبحان الله"));
        views.setTextViewText(R.id.tasbeehCount, ar(count));
        views.setTextViewText(R.id.tasbeehGoal, "من " + ar(goal));
        views.setProgressBar(R.id.tasbeehBar, goal, Math.min(goal, count), false);
        Intent tap = new Intent(context, TasbeehWidgetProvider.class).setAction(ACTION_TAP);
        views.setOnClickPendingIntent(R.id.tasbeehRoot, PendingIntent.getBroadcast(context, 7302, tap, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        manager.updateAppWidget(id, views);
    }
}
