package com.anyas.app;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** شاشة أذان هادئة اختيارية: اسم الصلاة والوقت وزر إيقاف الصوت. بلا صور. */
public class AdhanScreenActivity extends Activity {
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true); }
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        final String id = getIntent().getStringExtra("id");
        String title = getIntent().getStringExtra("title");
        if (title == null || title.trim().isEmpty()) title = "حان وقت الصلاة";
        int pad = (int) (28 * getResources().getDisplayMetrics().density);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setPadding(pad, pad, pad, pad);
        root.setBackgroundColor(Color.rgb(17, 18, 20));
        root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        TextView label = text("أذان", 15, Color.rgb(168, 154, 127), false);
        TextView name = text(title, 30, Color.rgb(228, 191, 132), true);
        String clock = new SimpleDateFormat("h:mm a", new Locale("ar")).format(new Date());
        TextView time = text(clock, 18, Color.rgb(239, 231, 214), false);
        TextView sub = text("الأذان الآن", 15, Color.rgb(168, 154, 127), false);
        root.addView(label); root.addView(name); root.addView(time); root.addView(sub);
        Button stop = button("إيقاف الصوت", true);
        stop.setOnClickListener(v -> {
            startService(new Intent(this, ReminderPlayerService.class).setAction(ReminderPlayerService.ACTION_DISMISS).putExtra("notificationKey", id));
            finish();
        });
        Button open = button("فتح أنياس", false);
        open.setOnClickListener(v -> {
            startActivity(new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP));
            finish();
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, (int) (52 * getResources().getDisplayMetrics().density));
        lp.topMargin = (int) (28 * getResources().getDisplayMetrics().density);
        root.addView(stop, lp);
        LinearLayout.LayoutParams lp2 = new LinearLayout.LayoutParams(lp);
        lp2.topMargin = (int) (10 * getResources().getDisplayMetrics().density);
        root.addView(open, lp2);
        setContentView(root);
    }

    private TextView text(String s, int sp, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s); t.setTextSize(sp); t.setTextColor(color); t.setGravity(Gravity.CENTER);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setPadding(0, (int) (6 * getResources().getDisplayMetrics().density), 0, 0);
        return t;
    }

    private Button button(String s, boolean primary) {
        Button b = new Button(this);
        b.setText(s); b.setAllCaps(false); b.setTextSize(16);
        GradientDrawable g = new GradientDrawable();
        g.setCornerRadius(18 * getResources().getDisplayMetrics().density);
        if (primary) { g.setColor(Color.rgb(212, 179, 111)); b.setTextColor(Color.rgb(17, 18, 20)); b.setTypeface(Typeface.DEFAULT_BOLD); }
        else { g.setColor(Color.TRANSPARENT); g.setStroke(2, Color.rgb(74, 59, 39)); b.setTextColor(Color.rgb(227, 191, 132)); }
        b.setBackground(g);
        return b;
    }
}
