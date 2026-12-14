package io.github.oxthac0.aodkaleidoscope;

import android.annotation.SuppressLint;
import android.app.Service;
import android.os.BatteryManager;
import android.service.dreams.DreamService;
import android.graphics.drawable.ColorDrawable;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

public class KaleidoscopeDreamService extends DreamService {
    private WebView webView;
    @Override
    @SuppressLint("AddJavascriptInterface")
    public void onDreamingStarted() {
        super.onDreamingStarted();
        setInteractive(false);
        setFullscreen(true);
        setScreenBright(false);
        webView = new WebView(this);
        MainActivity.configureWebView(webView);
        webView.addJavascriptInterface(new DreamBridge(), "AODNative");
        // Samsung can ignore window brightness during dreams. Dim all pixels,
        // including the clock, without changing system settings or the render loop.
        webView.setForeground(new ColorDrawable(0x88000000));
        setContentView(webView);
        webView.loadUrl("file:///android_asset/www/index.html?mode=dream&platform=android&dreamQuality=auto");
    }

    @Override
    public void onDreamingStopped() {
        if (webView != null) {
            android.view.ViewGroup parent = (android.view.ViewGroup) webView.getParent();
            if (parent != null) parent.removeView(webView);
            webView.destroy();
            webView = null;
        }
        super.onDreamingStopped();
    }

    private class DreamBridge { @JavascriptInterface public String batteryLevel(){ BatteryManager battery=(BatteryManager)getSystemService(Service.BATTERY_SERVICE); return String.valueOf(battery.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)); } }
}
