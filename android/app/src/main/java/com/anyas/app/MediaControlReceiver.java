package com.anyas.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Forwards the notification buttons to the page that is playing the audio. Does nothing for reminder or adhan playback. */
public class MediaControlReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        String cmd = intent == null ? null : intent.getStringExtra("cmd");
        if (cmd == null || !(cmd.equals("play") || cmd.equals("pause") || cmd.equals("stop"))) return;
        MainActivity activity = MainActivity.current;
        if (activity == null || activity.web == null) { MediaControl.hide(context); return; }
        final String js = "if (window.__anyasMediaCommand) window.__anyasMediaCommand('" + cmd + "');";
        activity.web.post(() -> activity.web.evaluateJavascript(js, null));
    }
}
