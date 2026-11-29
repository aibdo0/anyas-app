package com.anyas.app;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Typeface;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextPaint;

/** Draws a transparent quote card (text, reference, gold ornament and the Anyas name) into a bitmap. Never shortens the text: returns null when it does not fit at a readable size. */
final class QuoteRenderer {
    private static final int GOLD = 0xFFE3BF84;
    private static final int GOLD_SOFT = 0xFFF0DDB0;
    private static Typeface regular;
    private static Typeface bold;

    private QuoteRenderer() { }

    private static void loadFonts(Context context) {
        if (regular != null) return;
        try {
            regular = Typeface.createFromAsset(context.getAssets(), "assets/fonts/Amiri-400.ttf");
            bold = Typeface.createFromAsset(context.getAssets(), "assets/fonts/Amiri-700.ttf");
        } catch (Exception e) {
            regular = Typeface.DEFAULT;
            bold = Typeface.DEFAULT_BOLD;
        }
    }

    static Bitmap render(Context context, String text, String reference, int widthDp, int heightDp) {
        return draw(context, text, reference, widthDp, heightDp, true);
    }

    /** Fallback card when there is no content, or the text is too long to show whole. */
    static Bitmap message(Context context, String text, int widthDp, int heightDp) {
        return draw(context, text, "", widthDp, heightDp, false);
    }

    private static Bitmap draw(Context context, String text, String reference, int widthDp, int heightDp, boolean strict) {
        loadFonts(context);
        float density = context.getResources().getDisplayMetrics().density;
        int w = Math.max(1, Math.round(Math.max(120, widthDp) * density));
        int h = Math.max(1, Math.round(Math.max(60, heightDp) * density));
        float pad = 12f * density;
        TextPaint shadowed = new TextPaint(Paint.ANTI_ALIAS_FLAG);
        shadowed.setShadowLayer(6f * density, 0f, 1.5f * density, 0xB0000000);

        TextPaint brand = new TextPaint(shadowed);
        brand.setTypeface(bold);
        brand.setColor(GOLD);
        brand.setTextSize(11f * density);
        brand.setTextAlign(Paint.Align.CENTER);
        TextPaint ref = new TextPaint(shadowed);
        ref.setTypeface(regular);
        ref.setColor(GOLD_SOFT);
        ref.setTextSize(11f * density);

        float ornH = 12f * density;
        float brandH = 0f;
        StaticLayout refLayout = null;
        float refH = 0f;
        {
            // One bottom line: the reference, then the small brand name.
            String line = (reference != null && !reference.isEmpty() ? reference + "  \u00B7  " : "") + "أنياس";
            refLayout = layout(line, ref, (int) (w - 2 * pad), Layout.Alignment.ALIGN_CENTER);
            refH = refLayout.getHeight();
        }
        float room = h - 2 * pad * 0.6f - ornH - brandH - refH;

        TextPaint body = new TextPaint(shadowed);
        body.setTypeface(regular);
        body.setColor(0xFFFFFFFF);
        StaticLayout chosen = null;
        for (float sp = 22f; sp >= 14f; sp -= 1f) {
            body.setTextSize(sp * density);
            StaticLayout l = layout(text, body, (int) (w - 2 * pad), Layout.Alignment.ALIGN_CENTER);
            if (l.getHeight() <= room) { chosen = l; break; }
        }
        if (chosen == null) {
            if (strict) return null;
            body.setTextSize(14f * density);
            chosen = layout(text, body, (int) (w - 2 * pad), Layout.Alignment.ALIGN_CENTER);
        }

        Bitmap bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);
        float total = ornH + chosen.getHeight() + refH + brandH;
        float y = Math.max(pad * 0.6f, (h - total) / 2f);
        drawOrnament(canvas, w / 2f, y + ornH / 2f, density);
        y += ornH;
        canvas.save();
        canvas.translate(pad, y);
        chosen.draw(canvas);
        canvas.restore();
        y += chosen.getHeight();
        if (refLayout != null) {
            canvas.save();
            canvas.translate(pad, y);
            refLayout.draw(canvas);
            canvas.restore();
            y += refH;
        }
        return bitmap;
    }

    private static StaticLayout layout(String text, TextPaint paint, int width, Layout.Alignment alignment) {
        return StaticLayout.Builder.obtain(text, 0, text.length(), paint, Math.max(1, width))
                .setAlignment(alignment)
                .setLineSpacing(0f, 1.0f)
                .setIncludePad(false)
                .build();
    }

    private static void drawOrnament(Canvas canvas, float cx, float cy, float density) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(GOLD);
        p.setShadowLayer(3f * density, 0f, 1f * density, 0x90000000);
        diamond(canvas, p, cx, cy, 4.5f * density);
        diamond(canvas, p, cx - 13f * density, cy, 2.8f * density);
        diamond(canvas, p, cx + 13f * density, cy, 2.8f * density);
    }

    private static void diamond(Canvas canvas, Paint p, float cx, float cy, float r) {
        Path path = new Path();
        path.moveTo(cx, cy - r);
        path.lineTo(cx + r, cy);
        path.lineTo(cx, cy + r);
        path.lineTo(cx - r, cy);
        path.close();
        canvas.drawPath(path, p);
    }
}
