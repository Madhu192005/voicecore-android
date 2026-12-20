package com.madhu.voicecore;

import android.animation.ValueAnimator;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.ViewGroup;
import android.webkit.WebView;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {
    // The activity lifecycle runs on the main thread. Only the first creation
    // in this process can claim the intro, even if Android recreates the task.
    private static boolean launched;
    private LaunchOverlay intro;
    private boolean waitingForContent;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen splash = SplashScreen.installSplashScreen(this);
        boolean coldLaunch = !launched && savedInstanceState == null;
        launched = true;
        waitingForContent = coldLaunch;
        if (waitingForContent) {
            bridgeBuilder.addWebViewListener(new WebViewListener() {
                @Override
                public void onPageLoaded(WebView view) {
                    if (!waitingForContent) return;
                    view.postVisualStateCallback(0, new WebView.VisualStateCallback() {
                        @Override
                        public void onComplete(long requestId) {
                            waitingForContent = false;
                        }
                    });
                }

                @Override
                public void onReceivedError(WebView view) {
                    waitingForContent = false;
                }
            });
        }
        super.onCreate(savedInstanceState);
        if (bridge == null || !coldLaunch) return;
        if (waitingForContent) {
            // Keep the system surface until the local document can draw.
            // This is a failure ceiling, never a minimum animation duration.
            long deadline = SystemClock.uptimeMillis() + 2500;
            splash.setKeepOnScreenCondition(() -> {
                if (SystemClock.uptimeMillis() >= deadline) waitingForContent = false;
                return waitingForContent;
            });
        }
        if (!motionEnabled()) return;

        // Cover the first WebView frame with the same full-window artwork.
        // Android 12+ keeps its own surface above us until the exit callback.
        ViewGroup decor = (ViewGroup) getWindow().getDecorView();
        intro = new LaunchOverlay(decor);
        if (Build.VERSION.SDK_INT >= 31) {
            splash.setOnExitAnimationListener(provider -> {
                provider.remove();
                if (intro != null) intro.reveal();
            });
        } else {
            intro.reveal();
        }
    }

    private boolean motionEnabled() {
        if (Build.VERSION.SDK_INT >= 26) return ValueAnimator.areAnimatorsEnabled();
        return Settings.Global.getFloat(getContentResolver(), Settings.Global.ANIMATOR_DURATION_SCALE, 1f) > 0;
    }

    @Override
    public void onPause() {
        if (intro != null) {
            intro.dismiss();
            intro = null;
        }
        super.onPause();
    }
}
