package com.anyas.app;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Optional quiet adhan screen. Charcoal and gold like the app, a geometric eight-point star drawn in code
 * (no image file, nothing copied), the prayer name in Amiri, the time in Tajawal (both OFL, already bundled).
 * Two clear controls: stop the sound, open the app.
 */
public class AdhanScreenActivity extends Activity {
    private static final int GOLD = Color.rgb(212, 179, 111);
    private static final int GOLD_DEEP = Color.rgb(196, 154, 85);
    private static final int CREAM = Color.rgb(244, 236, 220);
    private static final int MUTED = Color.rgb(176, 163, 138);
    private static final int BG_TOP = Color.rgb(24, 20, 14);
    private static final int BG_BOTTOM = Color.rgb(13, 14, 16);

    private float dp;

    private int dp(float v) { return Math.round(v * dp); }

    private Typeface font(String file, Typeface fallback) {
        try { return Typeface.createFromAsset(getAssets(), "assets/fonts/" + file); } catch (Exception e) { return fallback; }
    }

    /** Eight-point star made of two squares, thin gold lines, soft glow behind it. */
    private static class Ornament extends View {
        private final Paint line = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint dots = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint glow = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint fill = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final float stroke;
        Ornament(Context c, float density) {
            super(c);
            stroke = 1.4f * density;
            line.setStyle(Paint.Style.STROKE);
            line.setStrokeJoin(Paint.Join.MITER);
            dots.setStyle(Paint.Style.FILL);
            setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
        }
        private Path star(float cx, float cy, float r, double rot) {
            Path p = new Path();
            for (int sq = 0; sq < 2; sq++) {
                for (int i = 0; i < 4; i++) {
                    double a = Math.toRadians(rot + sq * 45 + i * 90);
                    float x = (float) (cx + r * Math.cos(a)), y = (float) (cy + r * Math.sin(a));
                    if (i == 0) p.moveTo(x, y); else p.lineTo(x, y);
                }
                p.close();
            }
            return p;
        }
        @Override protected void onDraw(Canvas c) {
            float w = getWidth(), h = getHeight(), cx = w / 2f, cy = h / 2f, R = Math.min(w, h) / 2f;
            glow.setShader(new RadialGradient(cx, cy, R, new int[]{Color.argb(70, 212, 179, 111), Color.argb(0, 212, 179, 111)}, new float[]{0f, 1f}, Shader.TileMode.CLAMP));
            c.drawCircle(cx, cy, R, glow);
            line.setStrokeWidth(stroke);
            line.setColor(Color.argb(70, 212, 179, 111));
            c.drawCircle(cx, cy, R * 0.97f, line);
            line.setColor(Color.argb(210, 212, 179, 111));
            c.drawPath(star(cx, cy, R * 0.9f, 0), line);
            // quiet centre: a dark disc so no line crosses the text, with a fine gold ring
            fill.setStyle(Paint.Style.FILL);
            fill.setColor(Color.argb(235, 17, 15, 11));
            c.drawCircle(cx, cy, R * 0.67f, fill);
            line.setColor(Color.argb(150, 212, 179, 111));
            c.drawCircle(cx, cy, R * 0.67f, line);
            line.setColor(Color.argb(55, 212, 179, 111));
            c.drawCircle(cx, cy, R * 0.71f, line);
            dots.setColor(Color.argb(170, 212, 179, 111));
            for (int i = 0; i < 8; i++) {
                double a = Math.toRadians(i * 45 + 22.5);
                c.drawCircle((float) (cx + R * 0.97f * Math.cos(a)), (float) (cy + R * 0.97f * Math.sin(a)), stroke * 1.6f, dots);
            }
        }
    }

    /** Thin line, small diamond, thin line. */
    private static class Divider extends View {
        private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final float d;
        Divider(Context c, float density) { super(c); d = density; setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO); }
        @Override protected void onDraw(Canvas c) {
            float w = getWidth(), cy = getHeight() / 2f, cx = w / 2f, s = 4f * d, gap = 14f * d;
            p.setColor(Color.argb(110, 212, 179, 111));
            p.setStrokeWidth(1f * d);
            c.drawLine(cx - gap - 56f * d, cy, cx - gap, cy, p);
            c.drawLine(cx + gap, cy, cx + gap + 56f * d, cy, p);
            p.setColor(Color.argb(230, 212, 179, 111));
            Path dia = new Path();
            dia.moveTo(cx, cy - s); dia.lineTo(cx + s, cy); dia.lineTo(cx, cy + s); dia.lineTo(cx - s, cy); dia.close();
            c.drawPath(dia, p);
        }
    }

    private TextView text(String s, float sp, int color, Typeface tf) {
        TextView t = new TextView(this);
        t.setText(s); t.setTextSize(sp); t.setTextColor(color); t.setGravity(Gravity.CENTER);
        t.setTypeface(tf); t.setIncludeFontPadding(false);
        return t;
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        dp = getResources().getDisplayMetrics().density;
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true); }
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        // الشاشة لا تبقى مضاءة بلا نهاية إن لم يلمسها أحد: تُغلق بعد عشر دقائق.
        new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> { if (!isFinishing()) finish(); }, 10L * 60L * 1000L);
        getWindow().setStatusBarColor(BG_TOP);
        getWindow().setNavigationBarColor(BG_BOTTOM);

        final String id = getIntent().getStringExtra("id");
        String title = getIntent().getStringExtra("title");
        if (title == null || title.trim().isEmpty()) title = "حان وقت الصلاة";
        title = title.trim();
        String lead = "حان وقت صلاة", name = title;
        int at = title.indexOf("صلاة ");
        if (at >= 0 && at + 5 < title.length()) { lead = title.substring(0, at + 4).trim(); name = title.substring(at + 5).trim(); }

        Typeface tajawal = font("Tajawal-500.ttf", Typeface.DEFAULT);
        Typeface tajawalBold = font("Tajawal-700.ttf", Typeface.DEFAULT_BOLD);
        Typeface amiri = font("Amiri-700.ttf", Typeface.DEFAULT_BOLD);

        GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{BG_TOP, BG_BOTTOM});

        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setBackground(bg);
        scroll.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setGravity(Gravity.CENTER_HORIZONTAL);
        col.setPadding(dp(24), dp(36), dp(24), dp(28));
        scroll.addView(col, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        // top label
        TextView label = text("الأذان الآن", 13f, MUTED, tajawal);
        label.setLetterSpacing(0.04f);
        label.setPadding(dp(16), dp(7), dp(16), dp(7));
        GradientDrawable chip = new GradientDrawable();
        chip.setCornerRadius(dp(20)); chip.setStroke(dp(1), Color.argb(90, 212, 179, 111)); chip.setColor(Color.argb(18, 212, 179, 111));
        label.setBackground(chip);
        col.addView(label, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        View topSpace = new View(this);
        col.addView(topSpace, new LinearLayout.LayoutParams(1, 0, 1f));

        // ornament with the name inside
        int size = Math.min(getResources().getDisplayMetrics().widthPixels - dp(48), dp(330));
        FrameLayout badge = new FrameLayout(this);
        badge.addView(new Ornament(this, dp), new FrameLayout.LayoutParams(size, size));
        LinearLayout inner = new LinearLayout(this);
        inner.setOrientation(LinearLayout.VERTICAL);
        inner.setGravity(Gravity.CENTER);
        TextView leadView = text(lead, 14f, MUTED, tajawal);
        TextView nameView = text(name, name.length() > 7 ? 40f : 56f, GOLD, amiri);
        nameView.setPadding(0, dp(6), 0, dp(4));
        if (Build.VERSION.SDK_INT >= 28) nameView.setAccessibilityHeading(true);
        String clock = new SimpleDateFormat("h:mm a", new Locale("ar")).format(new Date());
        TextView timeView = text(clock, 21f, CREAM, tajawalBold);
        timeView.setPadding(0, dp(4), 0, 0);
        timeView.setTextDirection(View.TEXT_DIRECTION_LTR);
        inner.addView(leadView);
        inner.addView(nameView);
        inner.addView(timeView);
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(Math.round(size * 0.58f), ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER);
        badge.addView(inner, ip);
        col.addView(badge, new LinearLayout.LayoutParams(size, size));

        View mid = new View(this);
        col.addView(mid, new LinearLayout.LayoutParams(1, dp(18)));
        col.addView(new Divider(this, dp), new LinearLayout.LayoutParams(dp(220), dp(14)));
        TextView hint = text("يسكّت الصوت فقط", 13f, MUTED, tajawal);
        hint.setPadding(0, dp(14), 0, 0);
        col.addView(hint);

        View bottomSpace = new View(this);
        col.addView(bottomSpace, new LinearLayout.LayoutParams(1, 0, 1.2f));

        Button stop = new Button(this);
        stop.setText("إيقاف الصوت"); stop.setAllCaps(false); stop.setTextSize(18f); stop.setTypeface(tajawalBold); stop.setTextColor(Color.rgb(22, 18, 10));
        GradientDrawable g1 = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{Color.rgb(228, 194, 123), GOLD_DEEP});
        g1.setCornerRadius(dp(18));
        stop.setBackground(g1);
        stop.setStateListAnimator(null);
        stop.setContentDescription("إيقاف صوت الأذان");
        stop.setOnClickListener(v -> {
            startService(new Intent(this, ReminderPlayerService.class).setAction(ReminderPlayerService.ACTION_DISMISS).putExtra("notificationKey", id));
            finish();
        });
        LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(60));
        col.addView(stop, sp);

        Button open = new Button(this);
        open.setText("فتح أنياس"); open.setAllCaps(false); open.setTextSize(16f); open.setTypeface(tajawal); open.setTextColor(GOLD);
        GradientDrawable g2 = new GradientDrawable();
        g2.setCornerRadius(dp(18)); g2.setStroke(dp(1), Color.argb(130, 212, 179, 111)); g2.setColor(Color.TRANSPARENT);
        open.setBackground(g2);
        open.setStateListAnimator(null);
        open.setOnClickListener(v -> {
            startActivity(new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP));
            finish();
        });
        LinearLayout.LayoutParams op = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(52));
        op.topMargin = dp(12);
        col.addView(open, op);

        setContentView(scroll);
    }
}
