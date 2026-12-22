package com.xiaoai.phone;

import android.app.Activity;
import android.content.Intent;
import android.database.ContentObserver;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.*;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.Collections;
import java.util.Locale;
import java.util.TreeSet;

public final class MainActivity extends Activity {
    private static final String SHARE_LOG="XaScreenShare";
    private static final String ORIGIN="https://appassets.androidplatform.net";
    private WebView web;
    private android.widget.FrameLayout webHost;
    private FloatingWindow floating;
    private boolean perceptionReady;
    private final Handler shareRetryHandler=new Handler(Looper.getMainLooper());
    private final CompanionPulseService.Listener pulseListener=new CompanionPulseService.Listener(){
        public void pulse(String role,String session,String pkg,boolean perceptionDue,long revision){
            if(web==null)return;
            if(pkg.isEmpty()){
                backgroundPulse(role,revision);
                return;
            }
            captureShare(role,session,pkg,perceptionDue,revision,1);
        }
        private void captureShare(String role,String session,String pkg,boolean perceptionDue,long revision,int attempt){
            if(web==null||CompanionPulseService.listener!=this)return;
            final long delivery=perceptionDue?CompanionPulseService.pendingDelivery(role,revision):0;
            PhoneService service=PhoneService.instance;
            if(!perceptionReady||service==null||!CompanionPulseService.isSharing(role,session,pkg)
                ||!service.isSharedTargetForeground(pkg)){
                if(perceptionDue)backgroundPulse(role,revision);
                return;
            }
            service.captureSharedScreen(pkg,frame->{
                if(web==null||CompanionPulseService.listener!=this){
                    android.util.Log.d(SHARE_LOG,"bridge skipped: WebView changed");
                    return;
                }
                boolean sharing=CompanionPulseService.isSharing(role,session,pkg);
                if(!sharing||!frame.optBoolean("ok")){
                    android.util.Log.d(SHARE_LOG,sharing?"capture rejected":"bridge skipped: sharing stopped");
                    if(sharing&&PhoneService.instance==service&&service.isSharedTargetForeground(pkg)){
                        String why=frame.optString("why","未能截取画面");
                        long retryDelay=CompanionPulseClock.shareRetryDelay(attempt,frame.optBoolean("retryable"));
                        if(retryDelay>0){
                            CompanionPulseService.shareFeedback("截图暂未成功，正在重试");
                            android.util.Log.d(SHARE_LOG,"capture retry scheduled: next attempt="+(attempt+1));
                            shareRetryHandler.postDelayed(()->captureShare(role,session,pkg,perceptionDue,revision,attempt+1),retryDelay);
                            return;
                        }
                        CompanionPulseService.shareFeedback(why);
                        web.evaluateJavascript("window.xaLog?.('screen',"+JSONObject.quote(why)
                            +","+JSONObject.quote("本轮截图尝试 "+attempt+" 次")+")",null);
                    }
                    if(perceptionDue)backgroundPulse(role,revision);
                    return;
                }
                CompanionPulseService.shareFeedback("已获取画面，等待视觉模型处理");
                android.util.Log.d(SHARE_LOG,"bridge dispatch: JPEG chars="+frame.optString("image").length());
                JSONObject event=PhoneService.json("role",role,"source","screen","session",session,
                    "image",frame.optString("image"),"at",System.currentTimeMillis(),
                    "perceptionDue",perceptionDue,"revision",revision,"delivery",delivery);
                web.evaluateJavascript("window.XaPerception?.pulse("+event.toString()+")",null);
            });
        }
        private void backgroundPulse(String role,long revision){
            if(!CompanionPulseService.acceptsPulse(role,revision))return;
            JSONObject event=PhoneService.json("role",role,"source","background",
                "at",System.currentTimeMillis(),"revision",revision,"delivery",CompanionPulseService.pendingDelivery(role,revision));
            web.evaluateJavascript("window.XaPerception?.pulse("+event.toString()+")",null);
        }
        public void changed(){if(web!=null)web.evaluateJavascript("window.XaPerception?.sync()",null);}
        public boolean ready(){return perceptionReady;}
    };
    private ValueCallback<Uri[]> chooser;
    private boolean resumed;
    private boolean townLandscape;
    private boolean nightMarketFullscreen;
    private int priorSystemUiVisibility;
    private int priorCutoutMode;
    private int priorBarsBehavior;
    private int priorOrientation=android.content.pm.ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED;
    private void setTownLandscape(boolean enabled){
        if(enabled==townLandscape)return;
        if(enabled)priorOrientation=getRequestedOrientation();
        townLandscape=enabled;
        setRequestedOrientation(enabled?android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE:priorOrientation);
    }
    private void setNightMarketMode(boolean enabled){
        if(enabled==nightMarketFullscreen)return;
        nightMarketFullscreen=enabled;
        if(Build.VERSION.SDK_INT>=28){
            WindowManager.LayoutParams attributes=getWindow().getAttributes();
            if(enabled)priorCutoutMode=attributes.layoutInDisplayCutoutMode;
            attributes.layoutInDisplayCutoutMode=enabled
                ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES : priorCutoutMode;
            getWindow().setAttributes(attributes);
        }
        if(enabled){
            if(Build.VERSION.SDK_INT>=30){
                WindowInsetsController controller=getWindow().getInsetsController();
                if(controller!=null)priorBarsBehavior=controller.getSystemBarsBehavior();
            }else{
                priorSystemUiVisibility=getWindow().getDecorView().getSystemUiVisibility();
            }
            hideNightMarketBars();
        }else if(Build.VERSION.SDK_INT>=30){
            WindowInsetsController controller=getWindow().getInsetsController();
            if(controller!=null){
                controller.setSystemBarsBehavior(priorBarsBehavior);
                controller.show(WindowInsets.Type.systemBars());
            }
        }else{
            getWindow().getDecorView().setSystemUiVisibility(priorSystemUiVisibility);
        }
        setTownLandscape(enabled);
    }
    private void hideNightMarketBars(){
        if(Build.VERSION.SDK_INT>=30){
            WindowInsetsController controller=getWindow().getInsetsController();
            if(controller!=null){
                controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                controller.hide(WindowInsets.Type.systemBars());
            }
        }else{
            getWindow().getDecorView().setSystemUiVisibility(priorSystemUiVisibility
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }
    private void leaveLandscapeGame(){
        if(nightMarketFullscreen)setNightMarketMode(false);
        else if(townLandscape)setTownLandscape(false);
    }
    private BackupFiles backupFiles;
    private WanderModelExport wanderExport;
    private Live2DStore live2d;
    private SpeechInput speechInput;
    private static final String STAGE_HOST="live2d.xiaoai.invalid";
    private static WebResourceResponse notFound(){return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new java.io.ByteArrayInputStream(new byte[0]));}
    private JavaScriptReplyProxy statusReply;
    private long statusRevision;
    private final Handler statusHandler=new Handler(Looper.getMainLooper());
    private final Runnable refreshStatus=()->{if(resumed)publishStatus();};
    private final Runnable connectionListener=this::publishStatus;
    private final ContentObserver grantObserver=new ContentObserver(new Handler(Looper.getMainLooper())){
        @Override public void onChange(boolean selfChange){publishStatus();}
    };
    @Override public void onCreate(Bundle b) {
        super.onCreate(b);
        web=new WebView(this);
        // Do not waive renderer priority simply because the user switches apps.
        if(Build.VERSION.SDK_INT>=26)web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT,false);
        webHost=new android.widget.FrameLayout(this);
        webHost.addView(web,new android.widget.FrameLayout.LayoutParams(-1,-1));setContentView(webHost);
        floating=new FloatingWindow(this,web);
        CompanionPulseService.listener=pulseListener;
        WebSettings s=web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setDatabaseEnabled(true);
        // Call TTS arrives asynchronously after synthesis; a prior tap is no longer a media gesture.
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false); s.setAllowContentAccess(true); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        WebViewAssetLoader loader=new WebViewAssetLoader.Builder().addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
        backupFiles=new BackupFiles(this);
        wanderExport=new WanderModelExport(this);
        live2d=new Live2DStore(this);
        speechInput=new SpeechInput(this);
        WebViewAssetLoader.AssetsPathHandler stageAssets=new WebViewAssetLoader.AssetsPathHandler(this);
        WebViewAssetLoader stageLoader=new WebViewAssetLoader.Builder().setDomain(STAGE_HOST)
            .addPathHandler("/assets/live2d/",path->java.util.Arrays.asList("stage.html","bootstrap.js","renderer.js","host.js").contains(path)?stageAssets.handle("live2d/"+path):notFound())
            .addPathHandler("/private/",live2d::serve).build();
        web.setWebViewClient(new WebViewClient(){
            @Override public void onPageStarted(WebView v,String url,android.graphics.Bitmap favicon){
                statusReply=null;
                perceptionReady=false;
                leaveLandscapeGame();
                floating.onPageStarted();
                super.onPageStarted(v,url,favicon);
            }
            @Override public void onPageFinished(WebView v,String url){
                super.onPageFinished(v,url);
                if((ORIGIN+"/assets/index.html").equals(url)){backupFiles.installScript(v);live2d.installScript(v);speechInput.installScript(v);floating.syncWeb();}
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r){if(STAGE_HOST.equals(r.getUrl().getHost())){WebResourceResponse response=stageLoader.shouldInterceptRequest(r.getUrl());return response!=null?response:notFound();}return loader.shouldInterceptRequest(r.getUrl());}
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
                if(!r.isForMainFrame())return false;
                Uri u=r.getUrl();
                if(isAppOrigin(u)&&"/accessibility-diagnostics".equals(u.getPath())){
                    startActivity(new Intent(MainActivity.this,AccessibilityDiagnosticsActivity.class)
                            .putExtra("page_reported",statusReply!=null));
                    return true;
                }
                if(isAppOrigin(u)&&"/assets/index.html".equals(u.getPath()))return false;
                if("https".equals(u.getScheme())||"http".equals(u.getScheme()))try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception ignored){}
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams p){
                if(chooser!=null)chooser.onReceiveValue(null); chooser=cb;
                try{
                    Intent intent=p.createIntent();
                    if(p.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE)intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,true);
                    intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivityForResult(intent,42);return true;
                }catch(Exception first){
                    try{
                        Intent fallback=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                        String[] types=p.getAcceptTypes();
                        String type=types!=null&&types.length==1&&types[0].contains("/")?types[0]:"*/*";
                        fallback.setType(type);
                        if(types!=null&&types.length>1)fallback.putExtra(Intent.EXTRA_MIME_TYPES,types);
                        fallback.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,p.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
                        fallback.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivityForResult(fallback,42);return true;
                    }catch(Exception second){
                        chooser=null;cb.onReceiveValue(null);
                        android.widget.Toast.makeText(MainActivity.this,"无法打开文件选择器",android.widget.Toast.LENGTH_SHORT).show();return true;
                    }
                }
            }
        });
        if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)){
            backupFiles.bind(web,ORIGIN);
            wanderExport.bind(web,ORIGIN,false,name->{
                Intent save=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE,name);
                startActivityForResult(save,8633);
            });
            live2d.bind(web);
            speechInput.bind(web,ORIGIN);
            WebViewCompat.addWebMessageListener(web,"PhoneNative",Collections.singleton(ORIGIN),(view,msg,origin,main,reply)->{
                if(!main||!isAppOrigin(origin))return;
                String requestId=null;
                try{
                    String raw=msg.getData(); if(raw==null||raw.length()>230000)return;
                    JSONObject req=new JSONObject(raw);
                    String event=req.optString("event");
                    if("wander_role_result".equals(event)){
                        com.companion.wander.WanderRolePort.receive(req);
                        return;
                    }
                    if("wander_street_open".equals(event)){
                        runOnUiThread(()->startActivity(new Intent(this,com.companion.wander.PrivateWanderActivity.class)));
                        return;
                    }
                    if("town_orientation".equals(event)){boolean enabled=req.optBoolean("enabled");runOnUiThread(()->setTownLandscape(enabled));return;}
                    if("night_market_fullscreen".equals(event)){boolean enabled=req.optBoolean("enabled");runOnUiThread(()->setNightMarketMode(enabled));return;}
                    if("floating_state".equals(event)||"floating_caption".equals(event)){
                        floating.onWebEvent(event,req.getJSONObject("data"));return;
                    }
                    if(raw.length()>12000)return;
                    String id=req.getString("id"); requestId=id; JSONObject command=req.getJSONObject("command");
                    java.util.function.Consumer<JSONObject> respond=r->runOnUiThread(()->{try{reply.postMessage(PhoneService.json("id",id,"result",r).toString());}catch(Exception ignored){}});
                    String action=command.optString("action");
                    if("reply_hold".equals(action)){
                        boolean ok=CompanionPulseService.holdReply(this,command.optString("lease"));
                        respond.accept(PhoneService.result(ok,ok?"回信运行中":"后台服务暂不可用",""));return;
                    }
                    if("reply_release".equals(action)){
                        CompanionPulseService.releaseReply(this,command.optString("lease"));
                        respond.accept(PhoneService.result(true,"",""));return;
                    }
                    if("perception_ack".equals(action)){
                        CompanionPulseService.acknowledgePulse(command.optString("role"),command.optLong("revision",-1),command.optLong("delivery",0));
                        respond.accept(PhoneService.result(true,"",""));return;
                    }
                    if("perception_status".equals(action)){perceptionReady=true;respond.accept(CompanionPulseService.status());return;}
                    if("perception_adjust".equals(action)){
                        boolean ok=CompanionPulseService.adjust(this,command);
                        respond.accept(PhoneService.result(ok,ok?"感知频率已调整":"后台感知未启用或角色状态已变化",""));return;
                    }
                    if("perception_config".equals(action)){
                        if(!resumed){respond.accept(PhoneService.result(false,"请在小爱机内设置后台感知",""));return;}
                        boolean on=command.optBoolean("enabled");
                        if(on&&command.optString("role").isEmpty()){respond.accept(PhoneService.result(false,"请选择角色",""));return;}
                        boolean ok=CompanionPulseService.configure(this,command);
                        respond.accept(PhoneService.result(ok,ok?(on?"后台感知已开启":"后台感知已关闭"):"系统未允许后台服务启动",""));return;
                    }
                    if("screen_share_stop".equals(action)){
                        CompanionPulseService.stopShare(this);respond.accept(PhoneService.result(true,"已结束共享",""));return;
                    }
                    if("screen_share_start".equals(action)){
                        if(android.os.Build.VERSION.SDK_INT<30){respond.accept(PhoneService.result(false,"视觉共享需要 Android 11 或以上",""));return;}
                        if(!resumed||PhoneService.instance==null||!Settings.canDrawOverlays(this)||!Notifier.granted(this)){
                            respond.accept(PhoneService.result(false,"请先在设置开启无障碍、浮窗权限及通知权限",""));return;
                        }
                        String pkg=command.optString("pkg"),role=command.optString("role");
                        Intent target=PhoneService.blockedPackage(this,pkg)?null:getPackageManager().getLaunchIntentForPackage(pkg);
                        if(role.isEmpty()||target==null){
                            respond.accept(PhoneService.result(false,"请选择可共享的普通应用及角色",""));return;
                        }
                        new android.app.AlertDialog.Builder(this).setTitle("共享屏幕")
                            .setMessage("确认后打开所选应用，只有该应用处于前台时才获取真实画面，并发送给当前角色配置的视觉模型服务；首张成功进入采集后，间隔至少5分钟。Android 11–13 使用屏幕截图并裁剪所选应用；请勿共享他人隐私或敏感页面。通知栏可随时停止。")
                            .setNegativeButton("取消",(d,w)->respond.accept(PhoneService.result(false,"已取消","")))
                            .setPositiveButton("开始共享",(d,w)->{
                                floating.toggle(true);
                                boolean ok=CompanionPulseService.startShare(this,role,pkg);
                                if(!ok){
                                    respond.accept(PhoneService.result(false,"系统未允许共享服务启动",""));return;
                                }
                                try{
                                    startActivity(target);
                                    android.util.Log.d(SHARE_LOG,"share started; waiting for selected app");
                                    respond.accept(PhoneService.result(true,"已开始共享",""));
                                }catch(RuntimeException e){
                                    CompanionPulseService.stopShare(this);
                                    android.util.Log.w(SHARE_LOG,"target launch failed: "+e.getClass().getSimpleName());
                                    respond.accept(PhoneService.result(false,"无法打开所选应用，已结束共享",""));
                                }
                            }).setOnCancelListener(d->respond.accept(PhoneService.result(false,"已取消",""))).show();
                        return;
                    }
                    if("floating_status".equals(action)){respond.accept(floating.status());return;}
                    if("floating_caption_toggle".equals(action)){
                        if(!resumed){respond.accept(PhoneService.result(false,"请回到小爱机设置浮窗字幕",""));return;}
                        respond.accept(floating.setCaptionsEnabled(command.optBoolean("enabled")));return;
                    }
                    if("floating_toggle".equals(action)){
                        if(!resumed){respond.accept(PhoneService.result(false,"請先回到小愛機設定浮窗",""));return;}
                        respond.accept(floating.toggle(command.optBoolean("enabled")));return;
                    }
                    if("status".equals(action)){statusReply=reply;respond.accept(status());return;}
                    if("runtime_exit_history".equals(action)){
                        respond.accept(runtimeExitHistory());return;
                    }
                    if("accessibility_diagnostics_report".equals(action)){
                        respond.accept(PhoneService.json("ok",true,"report",AccessibilityDiagnostics.report(this,true,statusReply!=null)));
                        return;
                    }
                    if("app_lock_palette".equals(action)){
                        AppLocks.savePalette(this,command);respond.accept(PhoneService.result(true,"",""));return;
                    }
                    if("list_launchable_apps".equals(action)){respond.accept(listLaunchable(command.optString("filter"),command.optInt("limit",80)));return;}
                    if("app_lock_events".equals(action)){respond.accept(PhoneService.json("ok",true,"why","已讀取攔截紀錄","events",AppLocks.events(this)));return;}
                    if("notify_status".equals(action)){respond.accept(Notifier.status(this));return;}
                    if("notify_post".equals(action)){respond.accept(postNotify(command));return;}
                    if("notify_clear".equals(action)){Notifier.clear(this);respond.accept(PhoneService.result(true,"已清空通知欄",""));return;}
                    if("notify_permission".equals(action)){
                        if(!resumed){respond.accept(PhoneService.result(false,"請先回到小愛機再請求通知權限",""));return;}
                        Notifier.requestPermission(this);respond.accept(Notifier.status(this));return;
                    }
                    PhoneService service=PhoneService.instance;
                    if("disable".equals(action)){
                        CompanionPulseService.stopShare(this);
                        if(service!=null)service.revoke();
                        respond.accept(status());return;
                    }
                    if("authorize".equals(action)){
                        if(resumed){
                            try{startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));}
                            catch(android.content.ActivityNotFoundException e){
                                respond.accept(PhoneService.result(false,"無法打開系統無障礙設置", ""));return;
                            }
                        }
                        respond.accept(status());return;
                    }
                    if(service==null){
                        int grant=AccessibilityGrant.inspect(this).state();
                        String why=grant==GrantEvidence.YES
                                ?"系統已授權，無障礙服務未連接。可在設置查看「連接診斷」。"
                                :grant==GrantEvidence.UNKNOWN
                                ?"無法確認系統授權，請查看「連接診斷」，並非已確認未授權。"
                                :"系統未檢測到小愛機的授權，請查看「連接診斷」或系統設置。";
                        respond.accept(PhoneService.result(false,why,""));return;
                    }
                    if("cancel".equals(action)){service.cancel();respond.accept(PhoneService.result(true,"已停止", ""));return;}
                    if("lock_app".equals(action)||"unlock_app".equals(action)||"app_locks".equals(action)||"clear_app_locks".equals(action)){
                        if(!resumed){respond.accept(PhoneService.result(false,"请回到小爱机管理应用锁",""));return;}
                        respond.accept(service.appLockCommand(command));return;
                    }
                    if("open_app".equals(action)){
                        if(!resumed&&!service.hasTargetOnScreen()&&!CompanionPulseService.hasReplyHold(command.optString("lease"))){respond.accept(PhoneService.result(false,"請回到小愛機，或切回此任務正在操作的 App", ""));return;}
                        PhoneService.Target target=service.resolve(command.optString("app"));
                        if(target==null){respond.accept(PhoneService.result(false,"找不到可操作的 App", ""));return;}
                        service.launch(target,respond);return;
                    }
                    service.request(command,respond);
                }catch(RuntimeException | org.json.JSONException | LinkageError error){
                    AccessibilityDiagnostics.fault(this,"原生橋接命令處理",error);
                    if(requestId!=null){
                        try{reply.postMessage(PhoneService.json("id",requestId,"result",PhoneService.result(false,"原生橋接異常，請匯出連接診斷","")).toString());}
                        catch(RuntimeException ignored){}
                    }
                }
            });
        }
        try {
            getContentResolver().registerContentObserver(
                    Settings.Secure.getUriFor(Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES),false,grantObserver);
            getContentResolver().registerContentObserver(
                    Settings.Secure.getUriFor(Settings.Secure.ACCESSIBILITY_ENABLED),false,grantObserver);
        } catch(RuntimeException error){AccessibilityDiagnostics.fault(this,"監聽無障礙授權",error);}
        PhoneService.addConnectionListener(connectionListener);
        Notifier.ensure(this);
        // Android 13+ needs a runtime grant before the tray can carry anything.
        if(!Notifier.granted(this))Notifier.requestPermission(this);
        com.companion.wander.WanderRolePort.bindHost(web);
        web.loadUrl(ORIGIN+"/assets/index.html");
    }
    private JSONObject postNotify(JSONObject command){
        String kind=command.optString("kind");
        String channel="lock".equals(kind)||"guard".equals(kind)?Notifier.CHANNEL_GUARD:Notifier.CHANNEL_MSG;
        String fault=Notifier.post(this,channel,command.optString("title"),command.optString("body"));
        if(fault.isEmpty())return PhoneService.result(true,"已送出系統通知","");
        return PhoneService.json("ok",false,"need_permission","no_perm".equals(fault),"why","通知發不出去（"+fault+"）","screen","");
    }

    /** Launchable, non-system apps the page may offer for locking. Read-only, no service needed. */
    private JSONObject listLaunchable(String filter,int limit){
        int cap=(limit<1||limit>120)?80:limit;
        String want=filter==null?"":filter.trim().toLowerCase(Locale.ROOT);
        java.util.List<android.content.pm.ResolveInfo> found;
        try{
            found=getPackageManager().queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER),0);
        }catch(RuntimeException | LinkageError bad){
            AccessibilityDiagnostics.fault(this,"讀取已安裝 App",bad);
            return PhoneService.result(false,"讀不到已安裝的 App 清單","");
        }
        android.content.pm.PackageManager pm=getPackageManager();
        TreeSet<String> seen=new TreeSet<>();
        JSONArray apps=new JSONArray();
        int total=0;
        for(android.content.pm.ResolveInfo r:found){
            String pkg=r.activityInfo==null?"":r.activityInfo.packageName;
            if(pkg.isEmpty()||!seen.add(pkg))continue;
            String label="";
            try{label=r.loadLabel(pm).toString().trim();}catch(RuntimeException | LinkageError ignored){}
            if(label.isEmpty())label=pkg;
            String hay=(label+" "+pkg).toLowerCase(Locale.ROOT);
            if(!want.isEmpty()&&!hay.contains(want))continue;
            total++;
            if(apps.length()>=cap)continue;
            if(label.length()>24)label=label.substring(0,24)+"…";
            apps.put(PhoneService.json("pkg",pkg,"label",label,"lockable",AppLocks.lockable(this,pkg)));
        }
        return PhoneService.json("ok",true,"why","已列出 App","apps",apps,"total",total,"limit",cap);
    }

    private boolean isAppOrigin(Uri origin){
        int port=origin.getPort();
        return "https".equals(origin.getScheme())&&"appassets.androidplatform.net".equals(origin.getHost())
                &&origin.getUserInfo()==null&&(port==-1||port==443);
    }
    private JSONObject status(){
        boolean connected=PhoneService.instance!=null;
        AccessibilityGrant.Snapshot grant=AccessibilityGrant.inspect(this);
        int state=connected?GrantEvidence.YES:grant.state();
        return PhoneService.json("ok",true,"enabled",state==GrantEvidence.YES,"grantKnown",state!=GrantEvidence.UNKNOWN,
                "grantConflict",grant.conflict(),"connected",connected,"revision",++statusRevision);
    }
    private void publishStatus(){
        if(statusReply==null)return;
        try{statusReply.postMessage(PhoneService.json("event","accessibility_status","result",status()).toString());}
        catch(RuntimeException error){statusReply=null;AccessibilityDiagnostics.fault(this,"網頁狀態推送",error);}
    }
    @Override protected void onResume(){
        super.onResume();resumed=true;CompanionPulseService.restore(this);if(floating!=null)floating.onResume();publishStatus();
        if(web!=null)web.evaluateJavascript("window.xaRefreshChatOnResume?.()",null);
        // Huawei's permission UI may return before the service binding finishes.
        // Recheck briefly; never treat a settings grant as a real connection.
        statusHandler.removeCallbacks(refreshStatus);
        for(long delay:new long[]{250,750,1500,3000,6000})statusHandler.postDelayed(refreshStatus,delay);
    }
    @Override public void onRequestPermissionsResult(int request,String[] permissions,int[] grants){super.onRequestPermissionsResult(request,permissions,grants);if(speechInput!=null)speechInput.onPermissionResult(request);if(resumed&&floating!=null)floating.refreshService();}
    @Override protected void onPause(){if(speechInput!=null)speechInput.onPause();resumed=false;statusHandler.removeCallbacks(refreshStatus);super.onPause();}
    @Override protected void onStop(){super.onStop();if(floating!=null&&!isFinishing())floating.onBackground();}
    @Override public void onWindowFocusChanged(boolean hasFocus){
        super.onWindowFocusChanged(hasFocus);
        if(hasFocus&&nightMarketFullscreen)hideNightMarketBars();
    }
    @Override public void onConfigurationChanged(android.content.res.Configuration c){super.onConfigurationChanged(c);if(floating!=null)floating.onConfigurationChanged();}
    @Override protected void onActivityResult(int r,int c,Intent d){super.onActivityResult(r,c,d);if(r==8633&&wanderExport!=null){wanderExport.complete(c==RESULT_OK&&d!=null?d.getData():null);return;}if(live2d!=null&&live2d.onResult(r,c,d))return;if(backupFiles!=null&&backupFiles.onResult(r,c,d))return;if(r==42&&chooser!=null){
        ValueCallback<Uri[]> callback=chooser;chooser=null;
        Uri[] selected=null;
        if(c==RESULT_OK&&d!=null){
            java.util.LinkedHashSet<Uri> uris=new java.util.LinkedHashSet<>();
            android.content.ClipData clip=d.getClipData();
            if(clip!=null)for(int i=0;i<clip.getItemCount();i++){Uri uri=clip.getItemAt(i).getUri();if(uri!=null)uris.add(uri);}
            if(d.getData()!=null)uris.add(d.getData());
            if(!uris.isEmpty())selected=uris.toArray(new Uri[0]);
            else selected=WebChromeClient.FileChooserParams.parseResult(c,d);
        }
        callback.onReceiveValue(selected);
    }}
    private JSONObject runtimeExitHistory(){
        JSONArray records=new JSONArray();
        if(Build.VERSION.SDK_INT>=30){
            try{
                android.app.ActivityManager manager=getSystemService(android.app.ActivityManager.class);
                if(manager!=null){
                    for(android.app.ApplicationExitInfo info:manager.getHistoricalProcessExitReasons(getPackageName(),0,32)){
                        final String label;
                        switch(info.getReason()){
                            case android.app.ApplicationExitInfo.REASON_CRASH: label="Android 应用崩溃";break;
                            case android.app.ApplicationExitInfo.REASON_CRASH_NATIVE: label="Android 原生崩溃";break;
                            case android.app.ApplicationExitInfo.REASON_ANR: label="Android 应用未响应（ANR）";break;
                            case android.app.ApplicationExitInfo.REASON_LOW_MEMORY: label="Android 因内存不足终止进程";break;
                            case android.app.ApplicationExitInfo.REASON_SIGNALED: label="Android 进程被信号终止";break;
                            default: continue;
                        }
                        records.put(PhoneService.json("t",info.getTimestamp(),"m",label));
                        if(records.length()>=12)break;
                    }
                }
            }catch(RuntimeException ignored){return PhoneService.result(false,"系统退出记录不可用","");}
        }
        return PhoneService.json("ok",true,"records",records);
    }
    @Override public void onBackPressed(){if(townLandscape){web.evaluateJavascript("if(!window.__closeNightMarket?.() && window.__closeTownGame)window.__closeTownGame();",null);leaveLandscapeGame();return;}if(web.canGoBack())web.goBack();else if(CompanionPulseService.perceptionEnabled())moveTaskToBack(true);else super.onBackPressed();}
    @Override protected void onDestroy(){
        shareRetryHandler.removeCallbacksAndMessages(null);
        com.companion.wander.WanderRolePort.unbindHost(web);
        if(CompanionPulseService.listener==pulseListener){CompanionPulseService.listener=null;CompanionPulseService.pause(this);}
        statusHandler.removeCallbacks(refreshStatus);
        PhoneService.removeConnectionListener(connectionListener);
        getContentResolver().unregisterContentObserver(grantObserver);
        statusReply=null;
        if(PhoneService.instance!=null)PhoneService.instance.cancel();
        if(backupFiles!=null)backupFiles.close();
        if(wanderExport!=null)wanderExport.close();
        if(live2d!=null)live2d.close();
        if(speechInput!=null)speechInput.close();
        if(chooser!=null){chooser.onReceiveValue(null);chooser=null;}
        if(floating!=null)floating.close();
        if(web!=null)web.destroy();
        super.onDestroy();
    }
}

