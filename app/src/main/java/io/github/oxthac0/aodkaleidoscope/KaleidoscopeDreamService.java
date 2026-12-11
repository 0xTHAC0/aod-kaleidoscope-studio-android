package io.github.oxthac0.aodkaleidoscope;

import android.annotation.SuppressLint;
import android.app.Service;
import android.os.BatteryManager;
import android.service.dreams.DreamService;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

public class KaleidoscopeDreamService extends DreamService {
    private WebView webView;
    @Override @SuppressLint("AddJavascriptInterface") public void onDreamingStarted(){ super.onDreamingStarted(); setInteractive(false); setFullscreen(true); setScreenBright(true); webView=new WebView(this); MainActivity.configureWebView(webView); webView.addJavascriptInterface(new DreamBridge(),"AODNative"); setContentView(webView); webView.loadUrl("file:///android_asset/www/index.html?mode=dream&platform=android"); }
    @Override public void onDreamingStopped(){ if(webView!=null){webView.destroy();webView=null;} super.onDreamingStopped(); }
    private class DreamBridge { @JavascriptInterface public String batteryLevel(){ BatteryManager battery=(BatteryManager)getSystemService(Service.BATTERY_SERVICE); return String.valueOf(battery.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)); } }
}
