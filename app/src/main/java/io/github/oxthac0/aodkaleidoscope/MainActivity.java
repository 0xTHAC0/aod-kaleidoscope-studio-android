package io.github.oxthac0.aodkaleidoscope;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.os.BatteryManager;
import android.os.Bundle;
import android.content.Intent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import org.json.JSONObject;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;

public class MainActivity extends Activity {
    private static final int PICK_TEXTURE = 101;
    private WebView webView;
    private boolean ambientPreview;
    private volatile boolean editing;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"}) @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        ChargingMonitor.startIfEnabled(this);
        webView = new WebView(this); configureWebView(webView);
        webView.addJavascriptInterface(new AppBridge(), "AODNative"); setContentView(webView); loadStudio();
    }
    @SuppressLint("SetJavaScriptEnabled") static void configureWebView(WebView view) {
        WebSettings settings=view.getSettings(); settings.setJavaScriptEnabled(true); settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true); settings.setAllowContentAccess(true); view.setWebViewClient(new WebViewClient());
        view.setWebChromeClient(new WebChromeClient()); view.setBackgroundColor(0xFF000000);
        view.setLayerType(View.LAYER_TYPE_HARDWARE, null);
    }
    @SuppressWarnings("deprecation")
    private void immersive(boolean enabled) {
        getWindow().getDecorView().setSystemUiVisibility(enabled
            ? View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            : View.SYSTEM_UI_FLAG_VISIBLE);
    }
    private void loadStudio(){ immersive(false); editing=false; ambientPreview=false; getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); webView.loadUrl("file:///android_asset/www/index.html?platform=android"); }
    private void startAmbient(){ immersive(true); ambientPreview=true; getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); webView.loadUrl("file:///android_asset/www/index.html?mode=ambient&platform=android"); }
    private void pickTexture(){ Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT); intent.addCategory(Intent.CATEGORY_OPENABLE); intent.setType("image/*"); intent.addFlags(Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION); startActivityForResult(intent,PICK_TEXTURE); }
    @Override protected void onActivityResult(int request,int result,Intent data){ super.onActivityResult(request,result,data); if(request!=PICK_TEXTURE||result!=RESULT_OK||data==null)return; try {
        getContentResolver().takePersistableUriPermission(data.getData(),Intent.FLAG_GRANT_READ_URI_PERMISSION);
        File target=new File(getFilesDir(),"custom-texture"); try(InputStream input=getContentResolver().openInputStream(data.getData()); FileOutputStream output=new FileOutputStream(target)){byte[] b=new byte[8192];for(int n;(n=input.read(b))!=-1;)output.write(b,0,n);}
        webView.evaluateJavascript("window.receiveCustomTexture("+JSONObject.quote("file://"+target.getAbsolutePath())+")",null);
    }catch(Exception ignored){} }
    @Override @Deprecated public void onBackPressed(){ if(ambientPreview)loadStudio();
        else if(editing) webView.evaluateJavascript("window.closeEditor()", null);
        else super.onBackPressed(); }
    private int batteryLevel(){ BatteryManager battery=(BatteryManager)getSystemService(BATTERY_SERVICE); return battery.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY); }
    @Override protected void onResume() {
        super.onResume();
        if (webView != null) webView.evaluateJavascript("window.refreshChargingMonitor?.()", null);
    }

    private class AppBridge {
        @JavascriptInterface public boolean chargingEnabled(){ return ChargingMonitor.enabled(MainActivity.this); }
        @JavascriptInterface public void setChargingEnabled(boolean enabled){
            runOnUiThread(() -> {
                if (enabled && android.os.Build.VERSION.SDK_INT >= 33 &&
                        checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) !=
                        android.content.pm.PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},102);
                }
                ChargingMonitor.setEnabled(MainActivity.this,enabled);
            });
        }
        @JavascriptInterface public void setEditing(boolean value){ editing=value; }
        @JavascriptInterface public void startAmbientPreview(){runOnUiThread(()->startAmbient());}
        @JavascriptInterface public void exitAmbientPreview(){runOnUiThread(()->loadStudio());}
        @JavascriptInterface public void pickTexture(){runOnUiThread(()->pickTexture());}
        @JavascriptInterface public String batteryLevel(){return String.valueOf(MainActivity.this.batteryLevel());}
    }
}
