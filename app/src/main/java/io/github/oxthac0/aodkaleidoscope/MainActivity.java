package io.github.oxthac0.aodkaleidoscope;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.os.BatteryManager;
import android.os.Bundle;
import android.content.Intent;
import android.provider.Settings;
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

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"}) @Override public void onCreate(Bundle state) {
        super.onCreate(state); webView = new WebView(this); configureWebView(webView);
        webView.addJavascriptInterface(new AppBridge(), "AODNative"); setContentView(webView); loadStudio();
    }
    @SuppressLint("SetJavaScriptEnabled") static void configureWebView(WebView view) {
        WebSettings settings=view.getSettings(); settings.setJavaScriptEnabled(true); settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true); settings.setAllowContentAccess(true); view.setWebViewClient(new WebViewClient());
        view.setWebChromeClient(new WebChromeClient()); view.setBackgroundColor(0xFF000000);
    }
    private void loadStudio(){ ambientPreview=false; getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); webView.loadUrl("file:///android_asset/www/index.html?platform=android"); }
    private void startAmbient(){ ambientPreview=true; getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); webView.loadUrl("file:///android_asset/www/index.html?mode=ambient&platform=android"); }
    private void pickTexture(){ Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT); intent.addCategory(Intent.CATEGORY_OPENABLE); intent.setType("image/*"); intent.addFlags(Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION); startActivityForResult(intent,PICK_TEXTURE); }
    @Override protected void onActivityResult(int request,int result,Intent data){ super.onActivityResult(request,result,data); if(request!=PICK_TEXTURE||result!=RESULT_OK||data==null)return; try {
        getContentResolver().takePersistableUriPermission(data.getData(),Intent.FLAG_GRANT_READ_URI_PERMISSION);
        File target=new File(getFilesDir(),"custom-texture"); try(InputStream input=getContentResolver().openInputStream(data.getData()); FileOutputStream output=new FileOutputStream(target)){byte[] b=new byte[8192];for(int n;(n=input.read(b))!=-1;)output.write(b,0,n);}
        webView.evaluateJavascript("window.receiveCustomTexture("+JSONObject.quote("file://"+target.getAbsolutePath())+")",null);
    }catch(Exception ignored){} }
    @Override @Deprecated public void onBackPressed(){ if(ambientPreview)loadStudio(); else super.onBackPressed(); }
    private int batteryLevel(){ BatteryManager battery=(BatteryManager)getSystemService(BATTERY_SERVICE); return battery.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY); }
    private class AppBridge {
        @JavascriptInterface public void startAmbientPreview(){runOnUiThread(()->startAmbient());}
        @JavascriptInterface public void exitAmbientPreview(){runOnUiThread(()->loadStudio());}
        @JavascriptInterface public void openDreamSettings(){runOnUiThread(()->startActivity(new Intent(Settings.ACTION_DREAM_SETTINGS)));}
        @JavascriptInterface public void pickTexture(){runOnUiThread(()->pickTexture());}
        @JavascriptInterface public String batteryLevel(){return String.valueOf(MainActivity.this.batteryLevel());}
    }
}
