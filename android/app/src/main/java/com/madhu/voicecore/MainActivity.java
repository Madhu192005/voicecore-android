package com.madhu.voicecore;

import android.os.Bundle;
import android.os.SystemClock;
import android.webkit.WebView;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {
    private boolean waitingForContent;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen splash = SplashScreen.installSplashScreen(this);
        waitingForContent = savedInstanceState == null;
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
        if (bridge != null && waitingForContent) {
            // Keep the system surface until the local document can draw.
            // This is a failure ceiling, never a minimum animation duration.
            long deadline = SystemClock.uptimeMillis() + 2500;
            splash.setKeepOnScreenCondition(() -> {
                if (SystemClock.uptimeMillis() >= deadline) waitingForContent = false;
                return waitingForContent;
            });
        }
    }
}
