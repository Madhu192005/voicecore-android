package com.madhu.voicecore;

import android.animation.ArgbEvaluator;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.drawable.Drawable;
import android.os.SystemClock;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;

/** Decorative, process-start-only artwork. All distances use the splash vector's own scale. */
final class LaunchOverlay extends View {
    private static final int DURATION = 1200;
    private static final int FADE_START = 970;
    private static final float[] LEFT = { .52f, .88f, .63f, 1f, .45f, .69f, .38f, .25f };
    private static final float[] RIGHT = { .67f, .46f, 1f, .72f, .53f, .81f, .36f, .22f };
    private final Drawable logo;
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final int[] colors = new int[LEFT.length];
    private final Runnable failSafe = this::dismiss;
    private final ViewGroup window;
    private final OnLayoutChangeListener resize = (v, l, t, r, b, oldL, oldT, oldR, oldB) ->
        layout(0, 0, r - l, b - t);
    private boolean running;
    private boolean firstFrame = true;
    private long previousFrame;
    private float time;

    LaunchOverlay(ViewGroup decor) {
        super(decor.getContext());
        setBackgroundResource(R.color.launch_background);
        setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
        logo = getContext().getDrawable(R.drawable.echo_wave);
        logo.setBounds(0, 0, logo.getIntrinsicWidth(), logo.getIntrinsicHeight());
        ArgbEvaluator palette = new ArgbEvaluator();
        for (int i = 0; i < colors.length; i++) {
            colors[i] = (int) palette.evaluate(i / (float) (colors.length - 1), 0xff65e5e5, 0xff8b88f8);
        }
        // Ordinary decor children move when Android applies system bar insets.
        // The decor overlay keeps the same origin as the system splash surface.
        window = decor;
        layout(0, 0, decor.getWidth(), decor.getHeight());
        decor.addOnLayoutChangeListener(resize);
        decor.getOverlay().add(this);
    }

    void reveal() {
        if (running || getParent() == null) return;
        running = true;
        invalidate();
    }

    void dismiss() {
        window.removeCallbacks(failSafe);
        window.removeOnLayoutChangeListener(resize);
        window.getOverlay().remove(this);
    }

    @Override protected void onDraw(Canvas canvas) {
        try {
            if (firstFrame) {
                firstFrame = false;
                // No starting window means no exit callback. Fall back to
                // the first focused app frame, not a timer, for that case.
                window.postOnAnimation(() -> {
                    if (window.hasWindowFocus()) reveal();
                });
                window.postDelayed(failSafe, 10000);
            }
            if (running) {
                // Use rendered frames as the clock. Don't skip a whole syllable
                // when WebView startup or the system splash stalls the UI thread.
                long now = SystemClock.uptimeMillis();
                if (previousFrame != 0) time += Math.min(now - previousFrame, 80);
                previousFrame = now;
                window.removeCallbacks(failSafe);
                if (time >= DURATION) {
                    window.post(failSafe);
                    return;
                }
                setAlpha(1 - ease((time - FADE_START) / (DURATION - FADE_START)));
                postInvalidateOnAnimation();
                window.postDelayed(failSafe, 3500);
            }
            drawArtwork(canvas);
        } catch (RuntimeException error) {
            Log.w("EchoBase", "Skipping launch artwork", error);
            window.post(failSafe);
        }
    }

    private void drawArtwork(Canvas canvas) {
        float cx = getWidth() * .5f;
        float cy = getHeight() * .5f;
        float size = logo.getIntrinsicWidth();
        float scale = 1 + .06f * (ease(time / 230) - ease((time - 230) / 240));
        canvas.save();
        canvas.translate(cx, cy);
        canvas.scale(scale, scale);
        canvas.translate(-size / 2, -size / 2);
        logo.draw(canvas);
        canvas.restore();

        float envelope = ease((time - 140) / 155) * (1 - ease((time - 800) / 160));
        if (envelope <= 0) return;
        // The painted tile occupies 32 of the vector's 72 viewport units.
        float unit = size / 288;
        float offset = 82 * unit;
        float pitch = Math.min(11 * unit, (cx - offset - 16 * unit) / (LEFT.length - 1));
        if (pitch <= 0) return;
        drawBars(canvas, cx, cy, offset, pitch, unit, envelope, LEFT, -1);
        drawBars(canvas, cx, cy, offset, pitch, unit, envelope, RIGHT, 1);
    }

    private void drawBars(Canvas canvas, float cx, float cy, float offset, float pitch,
                          float unit, float envelope, float[] heights, int side) {
        float radius = Math.min(3 * unit, pitch * .31f);
        for (int i = 0; i < heights.length; i++) {
            float x = cx + side * (offset + i * pitch);
            // Three syllables with different attacks, accents and propagation.
            float t = time - 11 * i - side * 18;
            float amplitude = .76f * pulse(t, 315 + (i % 3) * 22, 137)
                + pulse(t, 538 - (i % 4) * 19, 122 + i * 4)
                + (.52f + (i % 3) * .15f) * pulse(t, 715 + side * i * 6, 130);
            float half = radius + unit * 41 * envelope * heights[i] * amplitude;
            paint.setColor(colors[i]);
            paint.setAlpha(Math.round(255 * envelope));
            canvas.drawRoundRect(x - radius, cy - half, x + radius, cy + half, radius, radius, paint);
        }
    }

    private static float pulse(float t, float center, float width) {
        return ease(1 - Math.abs(t - center) / width);
    }

    private static float ease(float t) {
        t = Math.max(0, Math.min(1, t));
        return t * t * (3 - 2 * t);
    }
}
