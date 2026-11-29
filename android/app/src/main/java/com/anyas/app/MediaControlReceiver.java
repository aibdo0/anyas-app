package com.anyas.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Forwards the notification buttons to the page that is playing the audio. Does nothing for reminder or adhan service playback. */
public class MediaControlReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        String cmd = intent == null ? null : intent.getStringExtra("cmd");
        if (cmd == null || !(cmd.equals("play") || cmd.equals("pause") || cmd.equals("stop") || cmd.equals("back") || cmd.equals("fwd"))) return;
        MediaControl.dispatch(context, cmd);
    }
}
