package io.github.oxthac0.aodkaleidoscope;

import android.app.Activity;
import android.content.*;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

public final class BenchActivity extends Activity {
    private static final String[] IDS = {"bloom", "orbital", "infinite"};
    private static final String[] NAMES = {"Celestial Bloom", "Orbital Clock", "Infinite Canvas"};
    private final Handler timer = new Handler(Looper.getMainLooper());
    private final StringBuilder csv = new StringBuilder();
    private final StringBuilder summary = new StringBuilder();
    private final ArrayList<Long> gaps = new ArrayList<>(19000);
    private WebView web;
    private Window.OnFrameMetricsAvailableListener listener;
    private static final String[] MODES = {"auto","standard","hd","ultra"};
    private String quality = "auto";
    private volatile int pixels, transitions;
    private static final int BLOCKS = 6, COUNT = 7;
    private int phase, slot, dropped, duration;
    private boolean smoke;
    private final ArrayList<Long> blockGaps = new ArrayList<>(10000);
    private int blockDropped;
    private double blockUsed;
    private float blockPeak;
    private Reading blockInitial;
    private boolean vector() { return (phase % 2 == 1) != (phase / 2 == 1); }
    // Original PNGs are in reverse artwork order, G (crimson) through A (champagne).
    private int preset() { return vector() ? 14 + slot : 6 - slot; }
    private String collection() { return vector() ? "SVG" : "PNG"; }
    private long start, lastFrame, nextSample;
    private Reading initial;
    private float peak;
    private boolean measuring;
    private String export;

    private final class Reading {
        final int level, charge, plugged, temperature;
        Reading() {
            Intent i = registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            level = i.getIntExtra(BatteryManager.EXTRA_LEVEL,-1);
            plugged = i.getIntExtra(BatteryManager.EXTRA_PLUGGED,-1);
            temperature = i.getIntExtra(BatteryManager.EXTRA_TEMPERATURE,Integer.MIN_VALUE);
            charge = getSystemService(BatteryManager.class).getIntProperty(BatteryManager.BATTERY_PROPERTY_CHARGE_COUNTER);
        }
        float celsius() { return temperature == Integer.MIN_VALUE ? Float.NaN : temperature / 10f; }
        boolean validCharge() { return charge > 0; }
    }

    @Override public void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT < 26) {
            screen("Android 8 or newer is required for frame timing.");
            return;
        }
        if (Build.MODEL.contains("sdk_gphone") && getIntent().getBooleanExtra("smoke",false)) smoke=true;
        export = getPreferences(0).getString("csv", null);
        if (smoke && Arrays.asList(MODES).contains(getIntent().getStringExtra("quality"))) {
            quality=getIntent().getStringExtra("quality");
            begin();
            return;
        }
        screen(getPreferences(0).getString("report",""));
    }

    private void screen(String message) {
        ScrollView scroll = new ScrollView(this);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        int pad = (int)(getResources().getDisplayMetrics().density*24);
        box.setPadding(pad,pad*2,pad,pad*2);
        scroll.addView(box);
        TextView title = new TextView(this);
        title.setText("Kaleidoscope Bench");
        title.setTextSize(26);
        box.addView(title);
        TextView body = new TextView(this);
        body.setTextSize(16);
        body.setPadding(0,pad,0,pad);
        body.setText(message+"\n\n"+(smoke?"Emulator smoke test":"30 minutes of playback  ·  10 per layout")+
            "\nCelestial Bloom → Orbital Clock → Infinite Canvas\n\n7 originals vs 7 vectors per layout\n5 minutes each  ·  12 slices  ·  1×\nFixed 40% window brightness\n\nUnplug and let the phone cool first. Leave the app in front. Back stops the run. Results stay on this phone until exported.");
        box.addView(body);
        if (export != null) {
            Button save = new Button(this);
            save.setText("Save latest CSV");
            save.setOnClickListener(v -> startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                .setType("text/csv").addCategory(Intent.CATEGORY_OPENABLE)
                .putExtra(Intent.EXTRA_TITLE,"kaleidoscope-"+System.currentTimeMillis()+".csv"),1));
            box.addView(save);
        }
        if (Build.VERSION.SDK_INT >= 26) {
            Spinner modes = new Spinner(this);
            modes.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,
                new String[]{"Auto (adaptive HD)", "Standard (512)", "HD (1080)", "Ultra HD (1440)"}));
            modes.setSelection(Arrays.asList(MODES).indexOf(quality));
            box.addView(modes);
            Button go = new Button(this);
            go.setText("Start benchmark");
            go.setOnClickListener(v -> {quality=MODES[modes.getSelectedItemPosition()];begin();});
            box.addView(go);
        }
        setContentView(scroll);
    }

    @Override protected void onActivityResult(int request,int result,Intent data) {
        super.onActivityResult(request,result,data);
        if (result != RESULT_OK || data == null) return;
        try(OutputStream out = getContentResolver().openOutputStream(data.getData())) {
            out.write(export.getBytes(StandardCharsets.UTF_8));
            Toast.makeText(this,"CSV saved",Toast.LENGTH_SHORT).show();
        } catch (Exception e) { screen("Export failed. Choose another location."); }
    }

    private void begin() {
        if (!smoke && new Reading().plugged!=0) {
            Toast.makeText(this,"Disconnect power before starting",Toast.LENGTH_LONG).show();
            return;
        }
        phase=slot=0;
        csv.setLength(0);
        summary.setLength(0);
        csv.append("layout,elapsed_ms,level_pct,charge_uAh,battery_C,plugged,avg_fps,p95_gap_ms,p99_gap_ms,max_gap_ms,gaps_over_42ms_pct,gap_count,missed_callbacks,used_mAh,peak_battery_C,model,api,phase_s,quality,canvas_px,transitions,block,collection,case_id,asset,row_type\n");
        Window w=getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WindowManager.LayoutParams params=w.getAttributes();
        params.screenBrightness=.4f;
        w.setAttributes(params);
        w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY |
            View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
        web=new WebView(this);
        MainActivity.configureWebView(web);
        web.addJavascriptInterface(new Object(){
            @JavascriptInterface public void resolution(int side, int count) {
                pixels=side;
                transitions=count;
            }
            @JavascriptInterface public String batteryLevel(){return String.valueOf(new Reading().level);}
        },"AODNative");
        setContentView(web);
        listener=(window,metrics,lost)->{
            if(!measuring)return;
            long t=metrics.getMetric(FrameMetrics.INTENDED_VSYNC_TIMESTAMP);
            dropped+=lost;
            if(t>lastFrame && lastFrame>0 && lost==0) gaps.add(t-lastFrame);
            lastFrame=t;
        };
        w.addOnFrameMetricsAvailableListener(listener,timer);
        timer.postDelayed(()->finishRun("Could not load renderer"),30000);
        web.setWebViewClient(new WebViewClient(){
            @Override public void onPageFinished(WebView v,String url){
                if(v==web) prepare();
            }
        });
        web.loadUrl("file:///android_asset/www/index.html?mode=dream&platform=android&benchmarkQuality="+quality);
    }

    private void prepare(){
        timer.removeCallbacksAndMessages(null);
        timer.postDelayed(()->finishRun("Could not load preset "+preset()),30000);
        duration=smoke ? 1000 : (slot+1)*300000/COUNT-slot*300000/COUNT;
        web.evaluateJavascript("chooseForAmbient("+preset()+");state.speed=1;state.N=12;"+
            "ambientDom.root.setAttribute('data-layout','"+IDS[phase/2]+"')",null);
        ready();
    }

    private void ready(){
        WebView current=web;
        current.evaluateJavascript("imageState["+preset()+"]==='loaded' && state.selected==="+preset()+
            " && !allocationFailed && ambientDom.root.getAttribute('data-layout')==='"+IDS[phase/2]+"'",ok->{
            if(web!=current)return;
            if(!"true".equals(ok)){timer.postDelayed(this::ready,100);return;}
            timer.removeCallbacksAndMessages(null);
            timer.postDelayed(this::startPhase,!smoke && phase==0 && slot==0 ? 8000 : 150);
        });
    }

    private void startPhase(){
        WebView current=web;
        // Match the motion and aperture for each pair, regardless of saved settings.
        current.evaluateJavascript((slot==0?"window.benchReset();":"")+
            "setTarget(...presets["+(14+slot)+"].seeds[0],false);"+
            "state.elapsed=0;state.last=performance.now();state.wake=1;true",result->{
            if(web!=current)return;
            if(!"true".equals(result)){finishRun("Motion setup failed");return;}
            if(slot==0){
                blockGaps.clear();
                blockDropped=0;
                blockUsed=0;
                blockPeak=Float.NEGATIVE_INFINITY;
            }
            gaps.clear();
            lastFrame=0;
            dropped=0;
            peak=Float.NEGATIVE_INFINITY;
            start=SystemClock.elapsedRealtime();
            nextSample=0;
            measuring=true;
            sample();
        });
    }

    private static String fmt(double value){
        return Double.isFinite(value)?String.format(Locale.US,"%.2f",value):"NA";
    }
    private double percentile(double p){
        return gaps.isEmpty()?Double.NaN:gaps.get((int)Math.ceil(gaps.size()*p)-1)/1e6;
    }
    private void sample(){
        long elapsed=SystemClock.elapsedRealtime()-start;
        Reading now=new Reading();
        if(!smoke && now.plugged!=0){finishRun("Stopped because power was connected.");return;}
        if(nextSample==0){
            initial=now;
            if(slot==0)blockInitial=now;
        }
        if(Float.isFinite(now.celsius()))peak=Math.max(peak,now.celsius());
        csv.append(IDS[phase/2]+","+elapsed+","+now.level+","+(now.validCharge()?now.charge:"NA")+","+fmt(now.celsius())+","+now.plugged+",");
        if(elapsed<duration){
            csv.append(",,,,,,,,,");
            metadata("sample");
            nextSample=Math.min(duration,nextSample+30000);
            timer.postDelayed(this::sample,Math.max(1,start+nextSample-SystemClock.elapsedRealtime()));
            return;
        }
        measuring=false;
        if(gaps.isEmpty()){finishRun("No frame timing available.");return;}
        double used=initial.validCharge() && now.validCharge()?(initial.charge-now.charge)/1000.0:Double.NaN;
        blockUsed+=used;
        blockPeak=Math.max(blockPeak,peak);
        blockDropped+=dropped;
        blockGaps.addAll(gaps);
        metrics(used,peak);
        metadata("preset");
        if(++slot<COUNT){ prepare(); return; }

        gaps.clear();
        gaps.addAll(blockGaps);
        dropped=blockDropped;
        csv.append(IDS[phase/2]+","+(smoke?7000:300000)+","+now.level+","+
            (now.validCharge()?now.charge:"NA")+","+fmt(now.celsius())+","+now.plugged+",");
        String fps=metrics(blockUsed,blockPeak);
        metadata("block");
        summary.append(NAMES[phase/2]+" · "+collection()+" · "+quality+" · "+pixels+" px\n"+
            fps+" FPS   ·   p95 "+fmt(percentile(.95))+" ms\n"+
            blockInitial.level+"% → "+now.level+"%   ·   "+fmt(blockUsed)+" mAh\n"+
            fmt(blockInitial.celsius())+" → "+fmt(now.celsius())+" °C   ·   peak "+fmt(blockPeak)+" °C\n"+
            (dropped>0?"Missing frame callbacks: "+dropped+"\n":"")+"\n");
        slot=0;
        if(++phase<BLOCKS) prepare();
        else finishRun(smoke?"Smoke test complete":"Benchmark complete");
    }

    private String metrics(double used,float maxTemp){
        Collections.sort(gaps);
        long sum=0,slow=0;
        for(long gap:gaps){sum+=gap;if(gap>42000000)slow++;}
        String fps=fmt(gaps.size()*1e9/sum);
        csv.append(fps+","+fmt(percentile(.95))+","+fmt(percentile(.99))+","+fmt(percentile(1))+
            ","+fmt(slow*100.0/gaps.size())+","+gaps.size()+","+dropped+","+fmt(used)+","+fmt(maxTemp)+",");
        return fps;
    }

    private void metadata(String kind){
        boolean block=kind.equals("block");
        csv.append("\""+Build.MODEL.replace("\"","") +"\","+Build.VERSION.SDK_INT+","+
            (block?(smoke?7:300):duration/1000.0)+","+quality+","+pixels+","+transitions+","+
            (phase+1)+","+collection()+","+(block?"ALL,ALL":"A-0"+(slot+1)+","+(char)('A'+preset()))+","+kind+"\n");
    }
    private void finishRun(String status){
        if(web==null)return;
        measuring=false;
        timer.removeCallbacksAndMessages(null);
        Window w=getWindow();
        w.removeOnFrameMetricsAvailableListener(listener);
        w.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
        WindowManager.LayoutParams params=w.getAttributes();
        params.screenBrightness=-1;
        w.setAttributes(params);
        WebView old=web;
        web=null;
        String report=status+"\n\n"+summary;
        if(phase==BLOCKS){
            export=csv.toString();
            if(smoke) for(String row:export.split("\n")) android.util.Log.i("KaleidoscopeBench",row);
            getPreferences(0).edit().putString("csv",export).putString("report",report).apply();
        }
        screen(report);
        old.destroy();
    }
    @Override protected void onPause(){
        if(web!=null)finishRun("Interrupted. Run again in the foreground.");
        super.onPause();
    }
    @Override public void onBackPressed(){
        if(web!=null)finishRun("Cancelled.");
        else super.onBackPressed();
    }
}
