package com.companion.wander;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.io.*;
import java.util.*;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import org.json.JSONObject;

/** Isolated offline WebView. Imported packs contain only local JSON and binary models, never executable pages. */
public final class PrivateWanderActivity extends Activity {
    private static final int PICK_PACK = 71;
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String START = ORIGIN + "/assets/wander/index.html";
    private static final Set<String> APP_FILES = new HashSet<>(Arrays.asList(
        "index.html", "play.js"));
    private static final ExecutorService PACK_IO = Executors.newSingleThreadExecutor();
    private WanderPackStore local, bundled;
    private boolean bundleOffered;
    private WebView web;
    private WanderRolePort rolePort;
    private TextView description;
    private Button picker;
    private Button playLocal, playBundled;
    private boolean preparingBundle, importing;
    private boolean busy(){return preparingBundle||importing;}

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        local=new WanderPackStore(getFilesDir(),false);
        bundled=new WanderPackStore(getFilesDir(),true);
        try{local.recover();}catch(IOException ignored){}
        try(InputStream marker=getAssets().open("wander/self-use.marker")){
            bundleOffered=marker.read()>=0;
        }catch(IOException absent){bundleOffered=false;}
        showPicker();
        if(bundleOffered) prepareBundle(state==null);
    }

    private void prepareBundle(boolean enter){
        preparingBundle=true;
        refreshControls();
        description.setText("正在准备内置街区…");
        PACK_IO.execute(()->{
            boolean ok;
            try{
                // Revalidate after an APK change, and only reuse the cached
                // slot for this installed base/split set.
                long stamp=getPackageManager().getPackageInfo(getPackageName(),0).lastUpdateTime;
                bundled.ensureBundle(()->getAssets().open("wander/bundled-private.zip"),Long.toString(stamp));
                ok=true;
            }catch(Exception e){ok=false;}
            final boolean ready=ok;
            runOnUiThread(()->{
                if(isFinishing()||isDestroyed())return;
                preparingBundle=false;
                refreshControls();
                if(ready&&enter&&!importing){openGame(bundled);return;}
                if(importing)return;
                description.setText(ready?"内置街区已准备好。":"内置街区校验失败。之前的地图和存档都保留了。");
            });
        });
    }

    private void refreshControls(){
        playBundled.setEnabled(!busy()&&bundleOffered&&bundled.exists());
        playLocal.setEnabled(!busy()&&local.exists());
        picker.setEnabled(!busy());
    }

    private void showPicker() {
        closeRolePort();
        if (web != null) { web.destroy(); web = null; }
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER);
        int pad = (int) (16 * getResources().getDisplayMetrics().density);
        panel.setPadding(pad,pad,pad,pad);
        description = new TextView(this);
        description.setGravity(Gravity.CENTER);
        description.setText(bundleOffered
            ?"与你漫游 · 暮色东京\n内置街区和本地地图分开保存，切换地图不会清空纪念册。"
            :"与你漫游 · 暮色东京\n资源仅保存在本机。请导入自己有权使用的街区资源包。");
        panel.addView(description);
        playBundled = new Button(this); playBundled.setText("进入内置街区");
        playBundled.setVisibility(bundleOffered?android.view.View.VISIBLE:android.view.View.GONE);
        playBundled.setOnClickListener(v -> openGame(bundled)); panel.addView(playBundled);
        playLocal = new Button(this); playLocal.setText("打开本地地图");
        playLocal.setOnClickListener(v -> openGame(local)); panel.addView(playLocal);
        picker = new Button(this); picker.setText("导入城市资源 ZIP");
        picker.setOnClickListener(v -> choosePack()); panel.addView(picker);
        Button close = new Button(this); close.setText("返回游戏大厅");
        close.setOnClickListener(v -> finish()); panel.addView(close);
        refreshControls();
        ScrollView scroll=new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.addView(panel);
        setContentView(scroll);
    }

    private void choosePack() {
        Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE);
        try { startActivityForResult(pick, PICK_PACK); }
        catch (ActivityNotFoundException e) { description.setText("找不到系统文件选择器。"); }
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code,result,data);
        if (code != PICK_PACK || result != RESULT_OK || data == null || data.getData() == null || importing) return;
        Uri uri = data.getData();
        importing = true; refreshControls(); description.setText("正在校验并导入到本地地图…");
        PACK_IO.execute(() -> {
            String error = null;
            try (InputStream source = getContentResolver().openInputStream(uri)) {
                if (source == null) throw new IOException("无法读取文件");
                local.importPack(source);
            } catch (Exception ex) { error = "导入失败，原地图未替换。请确认选的是街区资源 ZIP。"; }
            final String outcome = error;
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed()) return;
                importing = false; refreshControls();
                description.setText(outcome == null ? "已导入，可以打开本地地图。" : outcome);
            });
        });
    }

    private static String mime(String s) {
        return s.endsWith(".html")?"text/html":s.endsWith(".json")?"application/json":
            s.endsWith(".glb")?"model/gltf-binary":"text/javascript";
    }

    private WebResourceResponse loadResource(Uri uri, File selected) {
        if("https".equals(uri.getScheme())&&"appassets.androidplatform.net".equals(uri.getHost())&&uri.getPort()==-1) {
            String path=uri.getPath();
            try {
                if(path!=null&&path.startsWith("/assets/wander/")) {
                    String name=path.substring("/assets/wander/".length());
                    if(APP_FILES.contains(name))return new WebResourceResponse(mime(name),"UTF-8",getAssets().open("wander/"+name));
                } else if(path!=null&&path.startsWith("/wanderpack/")) {
                    String name=path.substring("/wanderpack/".length());
                    if(WanderPackStore.isPackFile(name))return new WebResourceResponse(mime(name),name.endsWith(".json")?"UTF-8":null,new FileInputStream(new File(selected,name)));
                }
            } catch(IOException ignored){}
        }
        return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),
            new ByteArrayInputStream(new byte[0]));
    }

    private void closeRolePort() {
        if(rolePort!=null){rolePort.close();rolePort=null;}
    }

    private void openGame(WanderPackStore selected) {
        if(busy()||web!=null||!selected.exists())return;
        final File selectedDirectory=selected.directory();
        web=new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setCacheMode(android.webkit.WebSettings.LOAD_NO_CACHE);
        web.getSettings().setAllowFileAccess(false);web.getSettings().setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req) {return loadResource(req.getUrl(),selectedDirectory);}
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest req) {return !START.equals(req.getUrl().toString());}
        });
        if(androidx.webkit.WebViewFeature.isFeatureSupported(androidx.webkit.WebViewFeature.WEB_MESSAGE_LISTENER)){
            rolePort=new WanderRolePort(this);
            final WanderRolePort port=rolePort;
            androidx.webkit.WebViewCompat.addWebMessageListener(web,"WanderRoleNative",Collections.singleton(ORIGIN),
                (view,msg,origin,main,reply)->{
                    if(!main||view!=web||!("https".equals(origin.getScheme())&&"appassets.androidplatform.net".equals(origin.getHost())&&(origin.getPort()==-1||origin.getPort()==443))||rolePort!=port)return;
                    String raw=msg.getData();
                    if(raw==null||raw.length()>4096)return;
                    try{port.request(new JSONObject(raw),result->{
                        if(view==web&&rolePort==port&&!isFinishing())reply.postMessage(result.toString());
                    });}catch(Exception ignored){}
                });
        }
        setContentView(web);
        web.loadUrl(START);
    }

    @Override protected void onPause(){ if(rolePort!=null)rolePort.setForeground(false); if(web!=null)web.onPause(); super.onPause(); }
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();if(rolePort!=null)rolePort.setForeground(true);}
    @Override public void onBackPressed(){if(web!=null)showPicker();else super.onBackPressed();}
    @Override protected void onDestroy(){closeRolePort();if(web!=null){web.destroy();web=null;}super.onDestroy();}
}
