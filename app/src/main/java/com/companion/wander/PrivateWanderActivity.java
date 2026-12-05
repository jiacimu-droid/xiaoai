package com.companion.wander;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.Gravity;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Spinner;
import android.widget.ArrayAdapter;
import java.nio.charset.StandardCharsets;
import java.io.*;
import java.util.*;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import org.json.JSONObject;

/** Isolated offline WebView. Imported packs contain only local JSON and binary models, never executable pages. */
public final class PrivateWanderActivity extends Activity {
    private static final int PICK_PACK = 71;
    private static final int PICK_AVATARS = 72;
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String START = ORIGIN + "/assets/wander/index.html";
    private static final Set<String> APP_FILES = new HashSet<>(Arrays.asList(
        "index.html", "play.js", "wandering.css", "jar.svg", "potion.svg"));
    private static final ExecutorService PACK_IO = Executors.newSingleThreadExecutor();
    private WanderPackStore local, bundled;
    private WanderAvatarStore avatars;
    private boolean avatarsReady, avatarsEmbedded;
    private Spinner playerAvatar, companionAvatar;
    private Button avatarPicker;
    private TextView avatarNotice;
    private boolean bundleEmbedded,bundleFailed,bundledReady,localReady;
    private Button retryBundle;
    private WebView web;
    private WanderRolePort rolePort;
    private TextView description;
    private Button picker;
    private Button playLocal, playBundled;
    private boolean preparingBundle, importing, transitioning;
    private boolean busy(){return preparingBundle||importing;}

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        local=new WanderPackStore(getFilesDir(),false);
        bundled=new WanderPackStore(getFilesDir(),true);
        avatars=new WanderAvatarStore(getFilesDir());
        try{local.recover();bundled.recover();avatars.recover();}catch(IOException ignored){}
        avatarsReady=avatars.ready();
        try(InputStream modelPack=getAssets().open(WanderAvatarStore.EMBEDDED)){avatarsEmbedded=modelPack.read()>=0;}catch(IOException absent){avatarsEmbedded=false;}
        try(InputStream marker=getAssets().open("wander/self-use.marker")){
            bundleEmbedded=marker.read()>=0;
        }catch(IOException absent){bundleEmbedded=false;}
        bundledReady=bundled.canPlay();localReady=local.canPlay();
        showPicker();
        if(bundleEmbedded){showLoading();prepareBundle(true);}
        else if(avatarsEmbedded&&!avatarsReady) prepareAvatarsOnly();
        else if(bundledReady||localReady) openGame(bundledReady?bundled:local);
    }

    // Keep a locally imported valid roster across ordinary updates. A bundled
    // roster is installed independently from the map, with its own transaction.
    private boolean installEmbeddedAvatars(){
        if(avatars.ready())return true;
        if(!avatarsEmbedded)return false;
        try(InputStream in=getAssets().open(WanderAvatarStore.EMBEDDED)){
            avatars.install(in);return avatars.ready();
        }catch(Exception invalid){return false;}
    }
    private void prepareAvatarsOnly(){
        if(busy())return;
        importing=true;refreshControls();
        PACK_IO.execute(()->{
            final boolean installed=installEmbeddedAvatars();
            runOnUiThread(()->{
                if(isFinishing()||isDestroyed())return;
                importing=false;avatarsReady=installed;refreshAvatarOptions();refreshControls();
            });
        });
    }
    private void prepareBundle(boolean enter){
        if(!bundleEmbedded||busy())return;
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
            final boolean retained=bundled.canPlay();
            final boolean installedAvatars=installEmbeddedAvatars();
            runOnUiThread(()->{
                if(isFinishing()||isDestroyed())return;
                preparingBundle=false;bundleFailed=!ready;bundledReady=retained;avatarsReady=installedAvatars;
                refreshAvatarOptions();refreshControls();
                if(enter&&!importing&&(bundledReady||localReady)){
                    openGame(bundledReady?bundled:local);return;
                }
                if(importing)return;
                if(enter)showPicker();
                description.setText(ready?"内置街区已准备好。":retained
                    ?"这次的内置素材没有更新成功。可以继续玩本机保留的版本，纪念册不受影响。"
                    :"内置素材没有解包成功。请先留出一些手机存储，再点「重新准备内置素材」。纪念册不会被清除。");
            });
        });
    }

    private void refreshControls(){
        playBundled.setVisibility(bundleEmbedded||bundledReady?android.view.View.VISIBLE:android.view.View.GONE);
        playBundled.setText(bundleEmbedded&&!bundleFailed?"进入内置街区":"打开上次的内置街区");
        playBundled.setEnabled(!busy()&&bundledReady);
        playLocal.setEnabled(!busy()&&localReady);
        retryBundle.setVisibility(bundleEmbedded&&(bundleFailed||!bundledReady)&&!busy()?android.view.View.VISIBLE:android.view.View.GONE);
        picker.setEnabled(!busy());
        avatarPicker.setEnabled(!busy());
        playerAvatar.setEnabled(!busy()&&avatarsReady);
        companionAvatar.setEnabled(!busy()&&avatarsReady);
    }

    private void showPicker() {
        closeRolePort();
        destroyWeb();
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER);
        int pad = (int) (16 * getResources().getDisplayMetrics().density);
        panel.setPadding(pad,pad,pad,pad);
        description = new TextView(this);
        description.setGravity(Gravity.CENTER);
        description.setText(bundleEmbedded
            ?"与你漫游 · 暮色东京\n内置街区和本地地图分开保存，切换地图不会清空纪念册。"
            :bundledReady?"当前是普通版 APK，但上次验证好的内置地图还在本机。"
            :"当前是普通版 APK，不含内置素材。可打开已导入的本地地图；纪念册不受影响。");
        panel.addView(description);
        avatarNotice=new TextView(this);
        panel.addView(avatarNotice);
        TextView playerLabel=new TextView(this);playerLabel.setText("我的三维形象");panel.addView(playerLabel);
        playerAvatar=new Spinner(this);panel.addView(playerAvatar);
        TextView companionLabel=new TextView(this);companionLabel.setText("同伴的三维形象和初始人设");panel.addView(companionLabel);
        companionAvatar=new Spinner(this);panel.addView(companionAvatar);
        avatarPicker=new Button(this);avatarPicker.setText("导入九柱人物 ZIP");
        avatarPicker.setOnClickListener(v->chooseFile(PICK_AVATARS));panel.addView(avatarPicker);
        refreshAvatarOptions();
        playBundled = new Button(this); playBundled.setText("进入内置街区");
        playBundled.setOnClickListener(v -> openGame(bundled)); panel.addView(playBundled);
        retryBundle=new Button(this);retryBundle.setText("重新准备内置素材");
        retryBundle.setOnClickListener(v->prepareBundle(true));panel.addView(retryBundle);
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

    private void refreshAvatarOptions(){
        ArrayList<String> labels=new ArrayList<>();
        labels.add("原有形象");
        if(avatarsReady)Collections.addAll(labels,WanderAvatarStore.LABELS);
        for(Spinner spinner:new Spinner[]{playerAvatar,companionAvatar}){
            ArrayAdapter<String> adapter=new ArrayAdapter<>(this,android.R.layout.simple_spinner_item,labels);
            adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
            spinner.setAdapter(adapter);
            String key=spinner==playerAvatar?"player":"companion";
            String saved=getSharedPreferences("wander-avatar-selection",MODE_PRIVATE).getString(key,"");
            int index=avatarsReady?Arrays.asList(WanderAvatarStore.IDS).indexOf(saved):-1;
            spinner.setSelection(index+1);
        }
        avatarNotice.setText(avatarsReady?"九柱形象已就绪，可独立选择双方外观。基础行走动画；特殊双人动作使用原有形象。":
            avatarsEmbedded?"正在准备内置人物；若失败可重新导入。":"可选：导入九柱人物包，不替换城市、角色记忆或原有形象。");
    }
    private String avatarChoice(Spinner spinner){
        int index=spinner.getSelectedItemPosition()-1;
        return avatarsReady&&index>=0&&index<WanderAvatarStore.IDS.length?WanderAvatarStore.IDS[index]:"";
    }
    private void choosePack(){chooseFile(PICK_PACK);}
    private void chooseFile(int request){
        Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE);
        try { startActivityForResult(pick, request); }
        catch (ActivityNotFoundException e) { description.setText("找不到系统文件选择器。"); }
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code,result,data);
        if ((code != PICK_PACK&&code!=PICK_AVATARS) || result != RESULT_OK || data == null || data.getData() == null || busy()) return;
        if(code==PICK_AVATARS){importAvatars(data.getData());return;}
        Uri uri = data.getData();
        importing = true; refreshControls(); description.setText("正在校验并导入到本地地图…");
        PACK_IO.execute(() -> {
            String error = null;
            try (InputStream source = getContentResolver().openInputStream(uri)) {
                if (source == null) throw new IOException("无法读取文件");
                local.importPack(source);
            } catch (Exception ex) { error = "导入失败，原地图未替换。请确认选的是街区资源 ZIP。"; }
            final String outcome = error;
            final boolean installed=local.canPlay();
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed()) return;
                importing = false; localReady=installed; refreshControls();
                description.setText(outcome == null ? "已导入，可以打开本地地图。" : outcome);
            });
        });
    }

    private void importAvatars(Uri uri){
        importing=true;refreshControls();description.setText("正在校验并安装九柱人物…");
        PACK_IO.execute(()->{
            boolean ok=false;
            try(InputStream in=getContentResolver().openInputStream(uri)){
                if(in==null)throw new IOException("无法读取人物包");
                avatars.install(in);ok=true;
            }catch(Exception invalid){}
            final boolean installed=avatars.ready(),success=ok;
            runOnUiThread(()->{
                if(isFinishing()||isDestroyed())return;
                importing=false;avatarsReady=installed;refreshAvatarOptions();refreshControls();
                description.setText(success?"九柱已导入。请选择双方形象后进入街区。":"人物导入失败，原有地图和人物未被替换。");
            });
        });
    }
    private static String mime(String s) {
        return s.endsWith(".html")?"text/html":s.endsWith(".json")?"application/json":
            s.endsWith(".css")?"text/css":s.endsWith(".svg")?"image/svg+xml":
            s.endsWith(".glb")?"model/gltf-binary":"text/javascript";
    }

    private WebResourceResponse loadResource(Uri uri, File selected, byte[] manifestOverride) {
        if("https".equals(uri.getScheme())&&"appassets.androidplatform.net".equals(uri.getHost())&&(uri.getPort()==-1||uri.getPort()==443)) {
            String path=uri.getPath();
            try {
                if(path!=null&&path.startsWith("/assets/wander/")) {
                    String name=path.substring("/assets/wander/".length());
                    if(APP_FILES.contains(name))return new WebResourceResponse(mime(name),"UTF-8",getAssets().open("wander/"+name));
                } else if(path!=null&&path.startsWith("/wanderpack/")) {
                    String name=path.substring("/wanderpack/".length());
                    if(name.equals("manifest.json")&&manifestOverride!=null)
                        return new WebResourceResponse("application/json","UTF-8",new ByteArrayInputStream(manifestOverride));
                    if(name.startsWith("avatars/")&&name.endsWith(".glb")){
                        String id=name.substring("avatars/".length(),name.length()-4);
                        File model=avatars.model(id);
                        if(model!=null&&model.isFile())return new WebResourceResponse("model/gltf-binary",null,new FileInputStream(model));
                    }
                    if(WanderPackStore.isPackFile(name))return new WebResourceResponse(mime(name),name.endsWith(".json")?"UTF-8":null,new FileInputStream(new File(selected,name)));
                }
            } catch(IOException ignored){}
        }
        return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),
            new ByteArrayInputStream(new byte[0]));
    }

    private void destroyWeb() {
        WebView old=web;web=null;
        if(old==null)return;
        android.view.ViewParent parent=old.getParent();
        if(parent instanceof android.view.ViewGroup)((android.view.ViewGroup)parent).removeView(old);
        old.destroy();
    }

    private void closeRolePort() {
        if(rolePort!=null){rolePort.close();rolePort=null;}
    }

    private void openGame(WanderPackStore selected) {
        if(busy()||web!=null||transitioning)return;
        if(!selected.canPlay()){
            if(selected==bundled){bundledReady=false;refreshControls();if(bundleEmbedded)prepareBundle(true);}
            else {localReady=false;refreshControls();description.setText("本地地图文件不完整，纪念册没有被清除。");}
            return;
        }
        final File selectedDirectory=selected.directory();
        final String player=avatarChoice(playerAvatar),companion=avatarChoice(companionAvatar);
        getSharedPreferences("wander-avatar-selection",MODE_PRIVATE).edit()
            .putString("player",player).putString("companion",companion).apply();
        final boolean hasHashira=avatarsReady&&avatars.ready();
        byte[] override=null;
        if(hasHashira||!player.isEmpty()||!companion.isEmpty()){
            try{
                File manifestFile=new File(selectedDirectory,"manifest.json");
                byte[] bytes=new byte[(int)manifestFile.length()];
                try(DataInputStream in=new DataInputStream(new FileInputStream(manifestFile))){in.readFully(bytes);}
                JSONObject manifest=new JSONObject(new String(bytes,StandardCharsets.UTF_8));
                // Register visitors independently of choosing either player's skin.
                // Only the installed, validated local avatar roster may enable them.
                if(hasHashira)manifest.put("hashiraLocal",true);
                else manifest.remove("hashiraLocal");
                override=WanderAvatarStore.select(manifest,player,companion).toString().getBytes(StandardCharsets.UTF_8);
            }catch(Exception bad){
                showPicker();description.setText("无法应用人物选择，原地图仍保留。请改回原有形象再试。");return;
            }
        }
        final byte[] manifestOverride=override;
        web=new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setCacheMode(android.webkit.WebSettings.LOAD_NO_CACHE);
        web.getSettings().setAllowFileAccess(false);web.getSettings().setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req) {return loadResource(req.getUrl(),selectedDirectory,manifestOverride);}
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest req) {return !START.equals(req.getUrl().toString());}
            @Override public void onReceivedError(WebView view,WebResourceRequest req,android.webkit.WebResourceError error) {
                if(req.isForMainFrame()&&view==web&&!isFinishing()&&!isDestroyed()){
                    showPicker();
                    description.setText("游戏页面没有打开，地图文件仍在，可以重试。这不是导入 ZIP 的问题。");
                }
            }
            @Override public boolean onRenderProcessGone(WebView view,android.webkit.RenderProcessGoneDetail detail){
                if(view==web&&!isFinishing()&&!isDestroyed()){
                    showPicker();
                    description.setText("地图文件仍在，但手机的网页渲染进程退出了。关掉其他占内存的应用后可以重试，不用重导素材。");
                }
                return true;
            }
        });
        if(androidx.webkit.WebViewFeature.isFeatureSupported(androidx.webkit.WebViewFeature.WEB_MESSAGE_LISTENER)){
            rolePort=new WanderRolePort(this,hasHashira,companion);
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
        if(androidx.webkit.WebViewFeature.isFeatureSupported(androidx.webkit.WebViewFeature.WEB_MESSAGE_LISTENER)){
            androidx.webkit.WebViewCompat.addWebMessageListener(web,"WanderDisplayNative",Collections.singleton(ORIGIN),
                (view,msg,origin,main,reply)->{
                    if(main&&view==web&&"https".equals(origin.getScheme())&&"appassets.androidplatform.net".equals(origin.getHost())&&
                        (origin.getPort()==-1||origin.getPort()==443)&&"appearance".equals(msg.getData()))leaveGame(true);
                });
        }
        FrameLayout container=new FrameLayout(this);
        container.addView(web,new FrameLayout.LayoutParams(-1,-1));
        Button exit=new Button(this);
        exit.setAllCaps(false);exit.setText("退出游戏");exit.setTextColor(Color.WHITE);exit.setTextSize(12);
        exit.setPadding(dp(10),0,dp(10),0);
        GradientDrawable border=new GradientDrawable();
        border.setColor(0xEE222222);border.setCornerRadius(dp(9));border.setStroke(dp(1),0x66FFFFFF);
        exit.setBackground(border);exit.setOnClickListener(v->leaveGame(false));
        FrameLayout.LayoutParams params=new FrameLayout.LayoutParams(dp(84),dp(44),Gravity.TOP|Gravity.CENTER_HORIZONTAL);
        params.topMargin=dp(6);container.addView(exit,params);
        setContentView(container);
        web.loadUrl(START);
    }

    @Override protected void onPause(){ if(rolePort!=null)rolePort.setForeground(false); if(web!=null)web.onPause(); super.onPause(); }
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();if(rolePort!=null)rolePort.setForeground(true);}
    private int dp(int value){return Math.round(value*getResources().getDisplayMetrics().density);}
    private void showLoading(){
        LinearLayout shell=new LinearLayout(this);
        shell.setGravity(Gravity.CENTER);shell.setOrientation(LinearLayout.VERTICAL);
        shell.setBackgroundColor(Color.WHITE);shell.addView(new ProgressBar(this));
        TextView text=new TextView(this);text.setTextColor(Color.DKGRAY);text.setPadding(0,dp(12),0,dp(12));
        text.setText("正在进入与你漫游…");shell.addView(text);
        Button close=new Button(this);close.setText("返回游戏大厅");close.setOnClickListener(v->leaveGame(false));
        shell.addView(close);setContentView(shell);
    }
    private void leaveGame(boolean appearance){
        if(transitioning||isFinishing()||isDestroyed())return;
        final WebView current=web;
        if(current==null){if(!appearance)finish();return;}
        transitioning=true;
        final Runnable done=()->{
            if(!transitioning)return;
            transitioning=false;
            if(isFinishing()||isDestroyed())return;
            if(appearance)showPicker();else finish();
        };
        current.postDelayed(done,400);
        try{
            current.evaluateJavascript("window.dispatchEvent(new Event('pagehide'))",result->{
                current.removeCallbacks(done);done.run();
            });
        }catch(RuntimeException ignored){done.run();}
    }
    @Override public void onBackPressed(){leaveGame(false);}
    @Override protected void onDestroy(){closeRolePort();destroyWeb();super.onDestroy();}
}
