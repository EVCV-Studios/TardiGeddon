package com.tardigeddon.app;

import android.content.pm.ActivityInfo;
import android.os.Bundle;
import android.view.WindowManager;
import androidx.activity.EdgeToEdge;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Our own plugins (Capacitor finds the npm ones by itself).
        registerPlugin(PlayBillingPlugin.class);
        registerPlugin(DisplayPlugin.class);
        registerPlugin(AgeSignalsPlugin.class);
        registerPlugin(SocialSignInPlugin.class);
        registerPlugin(ReviewPlugin.class);
        // Draw behind the system bars on every Android version, as Android 15+ already
        // does for apps targeting SDK 35+ (Google Play asks for this). The page keeps its
        // buttons clear of notches and bars itself (safe-area insets in style.css).
        EdgeToEdge.enable(this);
        super.onCreate(savedInstanceState);
        // The manifest's landscape lock, asked for again in code: some phones' systems ignore the manifest alone.
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        // Android's font size setting would enlarge only the text, not the buttons
        // around it, so words spilled out of FIRE and friends. The game scales its
        // whole interface by the same amount instead (DisplayPlugin, src/ui/textSize.ts).
        getBridge().getWebView().getSettings().setTextZoom(100);
        // The screen stays on while the game is open (turns can be slow to think about).
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        // Full screen: hide the status and navigation bars; a swipe from the edge shows them for a moment.
        if (hasFocus) {
            WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
            bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            bars.hide(WindowInsetsCompat.Type.systemBars());
        }
    }
}
