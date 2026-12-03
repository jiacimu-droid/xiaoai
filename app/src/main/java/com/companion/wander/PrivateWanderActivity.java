package com.companion.wander;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import org.json.JSONArray;
import org.json.JSONObject;

/** Isolated offline WebView. Imported packs contain only local JSON and binary models, never executable pages. */
public final class PrivateWanderActivity extends Activity {
    private static final int PICK_PACK = 71;
    private static final int MIB = 1024 * 1024;
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String START = ORIGIN + "/assets/wander/index.html";
    private static final Set<String> APP_FILES = new HashSet<>(Arrays.asList(
        "index.html", "play.js"));
    private static final ExecutorService PACK_IO = Executors.newSingleThreadExecutor();
    private File active;
    private WebView web;
    private WanderRolePort rolePort;
    private TextView description;
    private Button picker;
    private Button play;
    private boolean loading;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        active = new File(getFilesDir(), "wander-local-pack");
        File backup = new File(getFilesDir(), "wander-local-backup");
        if (!active.exists() && backup.isDirectory()) backup.renameTo(active);
        showPicker();
        openBundledPrivatePack();
    }

    private void openBundledPrivatePack() {
        // Public builds have neither this marker nor the private archive.
        try (InputStream marker = getAssets().open("wander/self-use.marker")) {
            if(marker.read() < 0) return;
        } catch(IOException absent) { return; }
        // Don't replace an existing source chosen by the owner. Its local
        // files and the WebView save survive APK updates.
        if(new File(active,"manifest.json").isFile()){openGame();return;}
        loading=true;picker.setEnabled(false);play.setEnabled(false);description.setText("正在准备内置街区…");
        PACK_IO.execute(()->{
            boolean ok;
            try(InputStream source=getAssets().open("wander/bundled-private.zip")){
                if(!new File(active,"manifest.json").isFile())install(source);
                ok=true;
            }catch(Exception ex){ok=false;}
            final boolean ready=ok;
            runOnUiThread(()->{
                if(isFinishing()||isDestroyed())return;
                loading=false;picker.setEnabled(true);play.setEnabled(new File(active,"manifest.json").isFile());
                if(ready)openGame();else description.setText("内置街区没通过资源校验。原有存档未删除。");
            });
        });
    }

    private void showPicker() {
        closeRolePort();
        if (web != null) { web.destroy(); web = null; }
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER);
        int pad = (int) (20 * getResources().getDisplayMetrics().density);
        panel.setPadding(pad,pad,pad,pad);
        description = new TextView(this);
        description.setGravity(Gravity.CENTER);
        description.setText("暮色东京 · 双人街区\n\n资源仅保存在本机，不上传。请导入自己有权使用的街区资源包。");
        panel.addView(description);
        play = new Button(this); play.setText("进入街区");
        play.setEnabled(new File(active,"manifest.json").isFile() && !loading);
        play.setOnClickListener(v -> openGame()); panel.addView(play);
        picker = new Button(this); picker.setText("导入城市资源 ZIP"); picker.setEnabled(!loading);
        picker.setOnClickListener(v -> choosePack()); panel.addView(picker);
        Button close = new Button(this); close.setText("返回游戏大厅");
        close.setOnClickListener(v -> finish()); panel.addView(close);
        setContentView(panel);
    }

    private void choosePack() {
        Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE);
        try { startActivityForResult(pick, PICK_PACK); }
        catch (ActivityNotFoundException e) { description.setText("找不到系统文件选择器。"); }
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code,result,data);
        if (code != PICK_PACK || result != RESULT_OK || data == null || data.getData() == null || loading) return;
        Uri uri = data.getData();
        loading = true; picker.setEnabled(false); play.setEnabled(false); description.setText("正在校验并导入资源…");
        PACK_IO.execute(() -> {
            String error = null;
            try (InputStream source = getContentResolver().openInputStream(uri)) {
                if (source == null) throw new IOException("无法读取文件");
                install(source);
            } catch (Exception ex) { error = "导入失败，原资源包未替换。请确认选的是街区资源 ZIP。"; }
            final String outcome = error;
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed()) return;
                loading = false; picker.setEnabled(true);
                play.setEnabled(new File(active,"manifest.json").isFile());
                description.setText(outcome == null ? "已导入。可以进入街区啦。" : outcome);
            });
        });
    }

    private static boolean modelPath(String s) { return s.matches("models/[A-Za-z0-9_-]{1,64}\\.glb"); }
    private static boolean isPackFile(String s) { return s.equals("manifest.json") || modelPath(s); }
    private static boolean validModel(File path) throws Exception {
        // GLB 2 and an embedded JSON chunk. Refuse external buffer/image URLs.
        try (DataInputStream in = new DataInputStream(new BufferedInputStream(new FileInputStream(path)))) {
            if (in.readInt()!=0x676c5446 || Integer.reverseBytes(in.readInt())!=2 ||
                Integer.toUnsignedLong(Integer.reverseBytes(in.readInt()))!=path.length()) return false;
            int size=Integer.reverseBytes(in.readInt());
            if (size<2 || size>3*MIB || size>path.length()-20 || in.readInt()!=0x4a534f4e) return false;
            byte[] bytes=new byte[size]; in.readFully(bytes);
            JSONObject doc=new JSONObject(new String(bytes, StandardCharsets.UTF_8).trim());
            for(String key:new String[]{"buffers","images"}) {
                JSONArray items=doc.optJSONArray(key);
                if(items!=null) for(int i=0;i<items.length();i++) {
                    JSONObject item=items.getJSONObject(i);
                    if(item.has("uri"))return false;
                    if("images".equals(key) && !item.has("bufferView"))return false;
                }
            }
            JSONArray required=doc.optJSONArray("extensionsRequired");
            if(required!=null) for(int i=0;i<required.length();i++)
                if(!"KHR_materials_unlit".equals(required.getString(i))
                    &&!"KHR_texture_transform".equals(required.getString(i)))return false;
            return true;
        }
    }

    private static Set<String> referencedModels(File manifest) throws Exception {
        byte[] bytes=new byte[(int)manifest.length()];
        try(DataInputStream in=new DataInputStream(new FileInputStream(manifest))){in.readFully(bytes);}
        JSONObject json=new JSONObject(new String(bytes,StandardCharsets.UTF_8));
        if(json.getInt("version")!=1)throw new IOException("资源版本不符");
        JSONObject layout=json.getJSONObject("layout"), actors=json.getJSONObject("actors");
        JSONArray chunks=layout.getJSONArray("chunks");
        if(chunks.length()<1||chunks.length()>20||layout.getJSONArray("nodes").length()>512||
            layout.getJSONArray("edges").length()>1536)throw new IOException("地图过大");
        Set<String> paths=new HashSet<>();
        for(int i=0;i<chunks.length();i++)paths.add(chunks.getJSONObject(i).getString("url"));
        for(String role:new String[]{"player","companion"})paths.add(actors.getJSONObject(role).getString("url"));
        for(String p:paths)if(!modelPath(p))throw new IOException("模型位置无效");
        return paths;
    }

    private void install(InputStream source) throws Exception {
        File staged = new File(getFilesDir(),"wander-local-stage");
        File backup = new File(getFilesDir(),"wander-local-backup");
        deleteTree(staged);
        if (!staged.mkdirs() || !new File(staged,"models").mkdir()) throw new IOException("无法创建资源目录");
        Set<String> files=new HashSet<>();
        int total=0;
        try {
            try(ZipInputStream input=new ZipInputStream(new BufferedInputStream(source))) {
                byte[] buf=new byte[32768]; ZipEntry entry;
                int entries=0;
                while((entry=input.getNextEntry())!=null) {
                    String name=entry.getName();
                    if(++entries>32)throw new IOException("文件过多");
                    if(entry.isDirectory()) { if(!name.equals("models/"))throw new IOException("目录无效"); continue; }
                    if(!isPackFile(name)||!files.add(name))throw new IOException("资源包存在额外内容");
                    File file=new File(staged,name);
                    int max=name.equals("manifest.json")?128*1024:30*MIB,size=0,n;
                    try(OutputStream out=new FileOutputStream(file)) {
                        while((n=input.read(buf))!=-1) {
                            size+=n;total+=n;
                            if(size>max||total>100*MIB)throw new IOException("资源包过大");
                            out.write(buf,0,n);
                        }
                    }
                    if(modelPath(name)&&!validModel(file))throw new IOException("模型结构无效");
                    input.closeEntry();
                }
            }
            if(!files.remove("manifest.json")||!files.equals(referencedModels(new File(staged,"manifest.json"))))
                throw new IOException("缺少模型或有多余文件");
            if(backup.exists()&&!active.exists()&&!backup.renameTo(active))throw new IOException("无法恢复原资源");
            deleteTree(backup);
            if(active.exists()&&!active.renameTo(backup))throw new IOException("无法备份原资源");
            if(!staged.renameTo(active)) {
                backup.renameTo(active);
                throw new IOException("无法保存资源");
            }
            deleteTree(backup);
        } finally { deleteTree(staged); }
    }

    private static void deleteTree(File f) {
        File[] children=f.listFiles();
        if(children!=null)for(File child:children)deleteTree(child);
        f.delete();
    }

    private static String mime(String s) {
        return s.endsWith(".html")?"text/html":s.endsWith(".json")?"application/json":
            s.endsWith(".glb")?"model/gltf-binary":"text/javascript";
    }

    private WebResourceResponse loadResource(Uri uri) {
        if("https".equals(uri.getScheme())&&"appassets.androidplatform.net".equals(uri.getHost())&&uri.getPort()==-1) {
            String path=uri.getPath();
            try {
                if(path!=null&&path.startsWith("/assets/wander/")) {
                    String name=path.substring("/assets/wander/".length());
                    if(APP_FILES.contains(name))return new WebResourceResponse(mime(name),"UTF-8",getAssets().open("wander/"+name));
                } else if(path!=null&&path.startsWith("/wanderpack/")) {
                    String name=path.substring("/wanderpack/".length());
                    if(isPackFile(name))return new WebResourceResponse(mime(name),name.endsWith(".json")?"UTF-8":null,new FileInputStream(new File(active,name)));
                }
            } catch(IOException ignored){}
        }
        return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),
            new ByteArrayInputStream(new byte[0]));
    }

    private void closeRolePort() {
        if(rolePort!=null){rolePort.close();rolePort=null;}
    }

    private void openGame() {
        web=new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);web.getSettings().setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req) {return loadResource(req.getUrl());}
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

    @Override protected void onPause(){ if(web!=null)web.onPause(); super.onPause(); }
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();}
    @Override public void onBackPressed(){if(web!=null)showPicker();else super.onBackPressed();}
    @Override protected void onDestroy(){closeRolePort();if(web!=null){web.destroy();web=null;}super.onDestroy();}
}
