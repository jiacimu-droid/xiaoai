package com.xiaoai.phone;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ResolveInfo;
import android.graphics.Path;
import android.graphics.Rect;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.WindowManager;
import android.util.DisplayMetrics;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.accessibility.AccessibilityWindowInfo;
import org.json.JSONObject;
import org.json.JSONArray;
import java.util.*;
import java.util.concurrent.CopyOnWriteArraySet;
import java.util.function.Consumer;

/** Operates on the foreground application selected by the active phone task. */
public final class PhoneService extends AccessibilityService {
    static volatile PhoneService instance;
    private static final Set<Runnable> CONNECTION_LISTENERS = new CopyOnWriteArraySet<>();
    private final Handler h=new Handler(Looper.getMainLooper());
    private String allowed=""; private long until=0, generation=0, observedAt=0;
    private boolean busy=false;
    private String draft="";
    private int draftWindow=-1;
    private boolean submitted=false;
    private AppLocks appLocks;
    private boolean acceptsEvents;
    private boolean firstEvent;
    static JSONObject json(Object... kv){JSONObject o=new JSONObject();try{for(int i=0;i<kv.length;i+=2)o.put((String)kv[i],kv[i+1]);}catch(Exception ignored){}return o;}
    static JSONObject result(boolean ok,String why,String screen){return json("ok",ok,"why",why,"screen",screen);}
    static void addConnectionListener(Runnable listener) { CONNECTION_LISTENERS.add(listener); }
    static void removeConnectionListener(Runnable listener) { CONNECTION_LISTENERS.remove(listener); }
    private void notifyConnection() {
        for (Runnable listener : CONNECTION_LISTENERS) {
            try { listener.run(); }
            catch (RuntimeException error) { AccessibilityDiagnostics.fault(this,"通知连接状态",error); }
        }
    }
    @Override public void onCreate(){
        super.onCreate();
        acceptsEvents=true;
        AccessibilityDiagnostics.created(this);
        // Enforcement announces itself through the tray, so the channels must
        // exist even when the activity has never been opened.
        Notifier.ensure(this);
    }
    @Override protected void onServiceConnected(){
        super.onServiceConnected();
        acceptsEvents=true;
        connected("callback");
    }
    private void connected(String evidence){
        AccessibilityDiagnostics.stage(this,evidence);
        if(instance==this)return;
        // Publish the actual system callback before optional lock initialization.
        // A vendor-specific failure in lock inspection must not break the service.
        instance=this;
        notifyConnection();
        try {
            appLocks=new AppLocks(this);
            appLocks.inspect();
        } catch (RuntimeException | LinkageError error) {
            AccessibilityDiagnostics.fault(this,"初始化应用锁",error);
            closeLocksSafely();
        }
    }
    @Override public void onAccessibilityEvent(AccessibilityEvent e){
        if(!acceptsEvents||e==null||(instance!=null&&instance!=this))return;
        if(e.getEventType()==AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED||e.getEventType()==AccessibilityEvent.TYPE_WINDOWS_CHANGED)shareWindowEpoch++;
        // A real system-delivered event proves this instance is reachable even
        // on devices where it arrives before the connection callback.
        if(instance==null)connected("event");
        if(!firstEvent){firstEvent=true;AccessibilityDiagnostics.firstEvent(this);}
        if(appLocks!=null){
            try { appLocks.onWindow(e); }
            catch (RuntimeException | LinkageError error) {
                AccessibilityDiagnostics.fault(this,"處理無障礙窗口事件",error);
                closeLocksSafely();
            }
        }
    }
    @Override public void onInterrupt(){cancel();}
    @Override public boolean onUnbind(Intent i){disconnect("unbind");return super.onUnbind(i);}
    @Override public void onDestroy(){disconnect("destroy");super.onDestroy();}
    private void disconnect(String reason){
        boolean wasActive=acceptsEvents;
        acceptsEvents=false;
        firstEvent=false;
        cancel();
        closeLocksSafely();
        if(wasActive&&(instance==null||instance==this))AccessibilityDiagnostics.stage(this,reason);
        if(instance==this){instance=null;notifyConnection();}
    }
    private void closeLocksSafely(){
        AppLocks locks=appLocks;
        appLocks=null;
        if(locks==null)return;
        try{locks.close();}
        catch(RuntimeException | LinkageError error){
            AccessibilityDiagnostics.fault(this,"關閉應用鎖",error);
        }
    }
    void cancel(){generation++;allowed="";until=0;observedAt=0;busy=false;clearDraft();submitted=false;}
    void revoke(){if(appLocks!=null)appLocks.command(json("action","clear_app_locks"));disconnect("disabled");disableSelf();}
    JSONObject appLockCommand(JSONObject command){return appLocks==null?result(false,"无障碍服务尚未连接",""):appLocks.command(command);}
    private void clearDraft(){draft="";draftWindow=-1;}
    static final class Target {final String pkg,label;Target(String p,String l){pkg=p;label=l;}}
    static boolean blockedPackage(Context c,String p){return p==null||p.isEmpty()||p.equals(c.getPackageName())||p.startsWith("com.android.")||p.startsWith("com.google.android.permissioncontroller")||p.contains("bank")||p.contains("alipay")||p.contains("wallet")||p.contains("password")||p.contains("authenticator");}
    private boolean blockedPackage(String p){return blockedPackage(this,p);}
    Target resolve(String name){
        if(name==null||name.trim().isEmpty())return null;String n=name.trim();
        Map<String,String> aliases=new HashMap<>();aliases.put("微信","com.tencent.mm");aliases.put("wechat","com.tencent.mm");aliases.put("qq","com.tencent.mobileqq");aliases.put("抖音","com.ss.android.ugc.aweme");aliases.put("小紅書","com.xingin.xhs");aliases.put("小红书","com.xingin.xhs");aliases.put("拼多多","com.xunmeng.pinduoduo");aliases.put("b站","tv.danmaku.bili");
        String wanted=aliases.getOrDefault(n.toLowerCase(Locale.ROOT),n);Target found=null;
        Intent i=new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        for(ResolveInfo ri:getPackageManager().queryIntentActivities(i,0)){
            String p=ri.activityInfo.packageName,l=ri.loadLabel(getPackageManager()).toString();
            if(!blockedPackage(p)&&(p.equalsIgnoreCase(wanted)||l.equalsIgnoreCase(wanted))){if(found!=null&&!found.pkg.equals(p))return null;found=new Target(p,l);}
        }return found;
    }
    void launch(Target t,Consumer<JSONObject> cb){
        if(busy){cb.accept(result(false,"另一動作尚未結束", ""));return;}
        if(appLocks!=null&&appLocks.blocked(t.pkg)){cb.accept(result(false,"这个应用目前已锁定", ""));return;}
        cancel();if(instance!=this||locked()){cb.accept(result(false,"無障礙已關閉或手機已鎖定",""));return;}
        Intent i=getPackageManager().getLaunchIntentForPackage(t.pkg);if(i==null){cb.accept(result(false,"無法開啟 App",""));return;}
        allowed=t.pkg;until=SystemClock.elapsedRealtime()+180000;long g=generation;busy=true;
        try{startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));}catch(Exception e){cancel();cb.accept(result(false,"Android 拒絕啟動",""));return;}
        h.postDelayed(()->waitForLaunch(g,cb,0),500);
    }
    private void waitForLaunch(long g,Consumer<JSONObject> cb,int attempt){
        if(g!=generation){cb.accept(result(false,"任务已停止",""));return;}
        if(root()!=null){finish(g,cb,true,"已观察到目标 App");return;}
        if(attempt>=20){busy=false;cb.accept(result(false,"未观察到目标 App，请检查是否已登录或被系统弹窗挡住",""));return;}
        h.postDelayed(()->waitForLaunch(g,cb,attempt+1),500);
    }
    private boolean locked(){KeyguardManager k=getSystemService(KeyguardManager.class);return k!=null&&k.isDeviceLocked();}
    boolean hasTargetOnScreen(){return !allowed.isEmpty()&&foregroundTarget()!=null;}
    private AccessibilityNodeInfo foregroundTarget(){
        AccessibilityNodeInfo active=getRootInActiveWindow();
        if(belongsToTarget(active))return active;
        List<AccessibilityWindowInfo> windows=getWindows();
        boolean keyboardActive=false;
        for(AccessibilityWindowInfo w:windows){
            if(w.getType()==AccessibilityWindowInfo.TYPE_INPUT_METHOD&&w.isActive())keyboardActive=true;
        }
        if(!keyboardActive)return null;
        for(AccessibilityWindowInfo w:windows){
            if(w.getType()!=AccessibilityWindowInfo.TYPE_APPLICATION||!w.isFocused())continue;
            AccessibilityNodeInfo r=w.getRoot();
            if(belongsToTarget(r))return r;
        }
        return null;
    }
    private boolean belongsToTarget(AccessibilityNodeInfo n){return n!=null&&n.getPackageName()!=null&&allowed.contentEquals(n.getPackageName());}
    private AccessibilityNodeInfo root(){
        if(instance!=this||locked()||SystemClock.elapsedRealtime()>until||allowed.isEmpty())return null;
        if(appLocks!=null&&appLocks.blocked(allowed))return null;
        AccessibilityNodeInfo r=foregroundTarget();if(r==null)return null;
        if(sensitive(r,0,new int[]{0}))return null;
        return r;
    }
    private boolean sensitive(AccessibilityNodeInfo n,int d,int[] count){
        if(n==null)return false;if(d>30||++count[0]>1000)return true;
        if(n.isPassword())return true;
        String v=String.valueOf(n.getText())+" "+String.valueOf(n.getContentDescription());
        if(n.isVisibleToUser()&&v.matches("(?is).*(驗證碼|验证码|支付密碼|支付密码|付款密碼|付款密码|輸入密碼|输入密码|one.time password|verification code|confirm payment).*"))return true;
        for(int j=0;j<n.getChildCount();j++)if(sensitive(n.getChild(j),d+1,count))return true;return false;
    }
    private DisplayMetrics screenMetrics(){DisplayMetrics m=new DisplayMetrics();WindowManager wm=getSystemService(WindowManager.class);if(wm!=null)wm.getDefaultDisplay().getRealMetrics(m);else m.setTo(getResources().getDisplayMetrics());return m;}
    private void dump(AccessibilityNodeInfo n,StringBuilder b,int depth,int[] count){
        if(n==null||depth>25||++count[0]>400||b.length()>3400)return;
        if(n.isVisibleToUser()&&!n.isPassword()){
            String t=n.getText()!=null?n.getText().toString():n.getContentDescription()!=null?n.getContentDescription().toString():"";
            if(t.trim().isEmpty()&&n.isEditable()&&n.getHintText()!=null)t=n.getHintText().toString();
            if(t.trim().isEmpty()&&(n.isEditable()||n.isClickable()))t=n.getViewIdResourceName()!=null?n.getViewIdResourceName():String.valueOf(n.getClassName());
            if(!t.trim().isEmpty()){Rect r=new Rect();n.getBoundsInScreen(r);DisplayMetrics m=screenMetrics();int w=m.widthPixels,ht=m.heightPixels;
                b.append(t.replaceAll("[\\r\\n]+"," ").substring(0,Math.min(120,t.replaceAll("[\\r\\n]+"," ").length()))).append(String.format(Locale.ROOT," (%.2f,%.2f)%s; ",r.exactCenterX()/Math.max(1,w),r.exactCenterY()/Math.max(1,ht),n.isEditable()?"[输入框]":n.isClickable()?"[可点击]":""));}
        }
        for(int j=0;j<n.getChildCount();j++)dump(n.getChild(j),b,depth+1,count);
    }
    // Sharing has its own read-only path; it cannot grant any task or gesture access.
    private long shareWindowEpoch=0;
    private boolean sharingCapture=false;
    boolean isSharedTargetForeground(String pkg){
        if(instance!=this||locked()||blockedPackage(pkg))return false;
        android.os.PowerManager power=getSystemService(android.os.PowerManager.class);
        if(power==null||!power.isInteractive())return false;
        AccessibilityNodeInfo root=getRootInActiveWindow();
        return root!=null&&pkg.contentEquals(root.getPackageName()==null?"":root.getPackageName());
    }
    private static final class SharedFrame {
        final int window; final Rect bounds; final List<Rect> masks; final long epoch;
        SharedFrame(int window,Rect bounds,List<Rect> masks,long epoch){this.window=window;this.bounds=bounds;this.masks=masks;this.epoch=epoch;}
        boolean matches(SharedFrame other){return other!=null&&window==other.window&&epoch==other.epoch&&bounds.equals(other.bounds)&&masks.equals(other.masks);}
    }
    private SharedFrame sharedFrame(String pkg){
        if(instance!=this||locked()||blockedPackage(pkg))return null;
        android.os.PowerManager power=getSystemService(android.os.PowerManager.class);
        if(power==null||!power.isInteractive()||getPackageManager().getLaunchIntentForPackage(pkg)==null)return null;
        AccessibilityNodeInfo r=getRootInActiveWindow();
        if(r==null||r.getPackageName()==null||!pkg.contentEquals(r.getPackageName())||sensitive(r,0,new int[]{0}))return null;
        Rect bounds=new Rect();
        List<AccessibilityWindowInfo> windows=getWindows();
        AccessibilityWindowInfo target=null;
        for(AccessibilityWindowInfo w:windows)if(w.getId()==r.getWindowId()&&w.getType()==AccessibilityWindowInfo.TYPE_APPLICATION&&w.isActive()){target=w;break;}
        if(target==null)return null;
        target.getBoundsInScreen(bounds);
        if(bounds.isEmpty())return null;
        List<Rect> masks=new ArrayList<>();
        // Android 11–13 capture the display. Crop to the chosen app and mask other visible windows.
        if(android.os.Build.VERSION.SDK_INT<34){
            DisplayMetrics m=screenMetrics();
            if(!bounds.intersect(0,0,m.widthPixels,m.heightPixels))return null;
            for(AccessibilityWindowInfo w:windows){
                if(w.getId()==target.getId()||w.getLayer()<target.getLayer())continue;
                Rect overlap=new Rect();w.getBoundsInScreen(overlap);
                if(overlap.intersect(bounds))masks.add(overlap);
            }
            masks.sort(Comparator.comparingInt((Rect b)->b.left).thenComparingInt(b->b.top).thenComparingInt(b->b.right).thenComparingInt(b->b.bottom));
        }
        return new SharedFrame(r.getWindowId(),bounds,masks,shareWindowEpoch);
    }
    private static JSONObject sharedCaptureFailure(String reason,boolean retryable){
        return json("ok",false,"why",reason,"retryable",retryable);
    }
    void captureSharedScreen(String pkg,Consumer<JSONObject> cb){
        if(android.os.Build.VERSION.SDK_INT<30){cb.accept(result(false,"Android 11 以下不支持无障碍截图",""));return;}
        if(sharingCapture){cb.accept(sharedCaptureFailure("上一帧尚未结束",true));return;}
        final SharedFrame before=sharedFrame(pkg);
        if(before==null){cb.accept(result(false,"已暂停：未处于所选应用或当前页面受保护",""));return;}
        sharingCapture=true;
        android.util.Log.d("XaScreenShare","capture requested: "+(android.os.Build.VERSION.SDK_INT>=34?"window":"cropped display"));
        try{
            TakeScreenshotCallback callback=new TakeScreenshotCallback(){
                @Override public void onSuccess(ScreenshotResult shot){
                    android.graphics.Bitmap hardware=null,software=null,cropped=null,scaled=null;
                    try{
                        SharedFrame after=sharedFrame(pkg);
                        if(!before.matches(after)){cb.accept(sharedCaptureFailure("窗口发生变化，已丢弃截图",true));return;}
                        hardware=android.graphics.Bitmap.wrapHardwareBuffer(shot.getHardwareBuffer(),shot.getColorSpace());
                        if(hardware==null)throw new IllegalStateException("截图不可用");
                        software=hardware.copy(android.graphics.Bitmap.Config.ARGB_8888,true);
                        if(software==null)throw new IllegalStateException("无法读取截图");
                        if(android.os.Build.VERSION.SDK_INT<34){
                            DisplayMetrics dm=screenMetrics();
                            if(software.getWidth()!=dm.widthPixels||software.getHeight()!=dm.heightPixels){
                                cb.accept(sharedCaptureFailure("屏幕尺寸已变化，已丢弃截图",true));return;
                            }
                            android.graphics.Canvas canvas=new android.graphics.Canvas(software);
                            android.graphics.Paint paint=new android.graphics.Paint();paint.setColor(android.graphics.Color.BLACK);
                            for(Rect mask:before.masks)canvas.drawRect(mask,paint);
                            Rect b=before.bounds;
                            cropped=android.graphics.Bitmap.createBitmap(software,b.left,b.top,b.width(),b.height());
                        }else cropped=software;
                        float scale=Math.min(1f,1080f/Math.max(cropped.getWidth(),cropped.getHeight()));
                        scaled=android.graphics.Bitmap.createScaledBitmap(cropped,Math.max(1,Math.round(cropped.getWidth()*scale)),Math.max(1,Math.round(cropped.getHeight()*scale)),true);
                        java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream();
                        if(!scaled.compress(android.graphics.Bitmap.CompressFormat.JPEG,75,out)||out.size()>600000)throw new IllegalStateException("截图编码失败");
                        if(!before.matches(sharedFrame(pkg))){cb.accept(sharedCaptureFailure("窗口发生变化，已丢弃截图",true));return;}
                        android.util.Log.d("XaScreenShare","capture encoded: "+scaled.getWidth()+"x"+scaled.getHeight()+", JPEG bytes="+out.size());
                        cb.accept(json("ok",true,"why","已获取真实应用画面","image","data:image/jpeg;base64,"+android.util.Base64.encodeToString(out.toByteArray(),android.util.Base64.NO_WRAP)));
                    }catch(RuntimeException e){
                        android.util.Log.w("XaScreenShare","capture processing failed: "+e.getClass().getSimpleName());
                        cb.accept(result(false,"截图不可用",""));
                    }
                    finally{
                        if(scaled!=null&&scaled!=cropped)scaled.recycle();
                        if(cropped!=null&&cropped!=software)cropped.recycle();
                        if(software!=null)software.recycle();if(hardware!=null)hardware.recycle();
                        shot.getHardwareBuffer().close();sharingCapture=false;
                    }
                }
                @Override public void onFailure(int errorCode){
                    sharingCapture=false;
                    android.util.Log.w("XaScreenShare","Android capture error="+errorCode);
                    String why=android.os.Build.VERSION.SDK_INT>=34&&errorCode==ERROR_TAKE_SCREENSHOT_SECURE_WINDOW
                        ?"该页面受系统保护，不允许截图":"系统未提供截图（"+errorCode+"）";
                    boolean retryable=errorCode==ERROR_TAKE_SCREENSHOT_INTERNAL_ERROR
                        ||errorCode==ERROR_TAKE_SCREENSHOT_INTERVAL_TIME_SHORT
                        ||(android.os.Build.VERSION.SDK_INT>=34&&errorCode==ERROR_TAKE_SCREENSHOT_INVALID_WINDOW);
                    cb.accept(sharedCaptureFailure(why,retryable));
                }
            };
            if(android.os.Build.VERSION.SDK_INT>=34)takeScreenshotOfWindow(before.window,getMainExecutor(),callback);
            else takeScreenshot(android.view.Display.DEFAULT_DISPLAY,getMainExecutor(),callback);
        }catch(RuntimeException e){
            sharingCapture=false;
            android.util.Log.w("XaScreenShare","capture request failed: "+e.getClass().getSimpleName());
            cb.accept(result(false,"系统截图不可用",""));
        }
    }
    private String observe(AccessibilityNodeInfo r){StringBuilder b=new StringBuilder();dump(r,b,0,new int[]{0});observedAt=SystemClock.elapsedRealtime();until=observedAt+180000;return "前台应用："+allowed+"；屏幕："+screenMetrics().widthPixels+"×"+screenMetrics().heightPixels+"；"+(b.length()==0?"没有可读控件；不要猜坐标":b.substring(0,Math.min(3500,b.length())));}
    private void finish(long g,Consumer<JSONObject> cb,boolean accepted,String why){
        if(g!=generation){cb.accept(result(false,"任務已停止", ""));return;}busy=false;AccessibilityNodeInfo r=root();
        if(r==null){observedAt=0;cb.accept(result(false,"目標畫面未確認、已離開授權 App 或受保護；不要盲目重試", ""));return;}
        cb.accept(result(accepted,why+"；僅為動作回執，不代表任務完成",observe(r)));
    }
    // Only the currently approved app window, not the whole display.
    // The caller asks explicitly for a fresh frame; secure windows remain inaccessible.
    private void captureWindow(AccessibilityNodeInfo r,Consumer<JSONObject> cb){
        if(android.os.Build.VERSION.SDK_INT<34){
            cb.accept(result(false,"Android 14 以下不支持独立窗口截图，请使用控件树",observe(r)));return;
        }
        final long g=generation;final int window=r.getWindowId();
        busy=true;
        try{
            takeScreenshotOfWindow(window,getMainExecutor(),new TakeScreenshotCallback(){
                @Override public void onSuccess(ScreenshotResult shot){
                    android.graphics.Bitmap hardware=null,software=null,scaled=null;
                    try{
                        AccessibilityNodeInfo current=root();
                        if(g!=generation||current==null||current.getWindowId()!=window){
                            cb.accept(result(false,"窗口已经变化，丢弃旧截图",""));return;
                        }
                        hardware=android.graphics.Bitmap.wrapHardwareBuffer(shot.getHardwareBuffer(),shot.getColorSpace());
                        if(hardware==null)throw new IllegalStateException("窗口截图不可用");
                        software=hardware.copy(android.graphics.Bitmap.Config.ARGB_8888,false);
                        if(software==null)throw new IllegalStateException("无法读取窗口截图");
                        float scale=Math.min(1f,1000f/Math.max(software.getWidth(),software.getHeight()));
                        scaled=android.graphics.Bitmap.createScaledBitmap(software,Math.max(1,Math.round(software.getWidth()*scale)),Math.max(1,Math.round(software.getHeight()*scale)),true);
                        java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream();
                        if(!scaled.compress(android.graphics.Bitmap.CompressFormat.JPEG,75,out))throw new IllegalStateException("截图编码失败");
                        cb.accept(json("ok",true,"why","已读取目标窗口图片；坐标以控件树为准","screen",observe(current),"image","data:image/jpeg;base64,"+android.util.Base64.encodeToString(out.toByteArray(),android.util.Base64.NO_WRAP)));
                    }catch(Exception e){cb.accept(result(false,"截图失败："+e.getMessage(),""));}
                    finally{if(scaled!=null&&scaled!=software)scaled.recycle();if(software!=null)software.recycle();if(hardware!=null)hardware.recycle();shot.getHardwareBuffer().close();if(g==generation)busy=false;}
                }
                @Override public void onFailure(int errorCode){if(g==generation)busy=false;AccessibilityNodeInfo current=root();cb.accept(result(false,"系统窗口截图不可用（"+errorCode+"），继续使用控件树",current==null?"":observe(current)));}
            });
        }catch(Exception e){busy=false;cb.accept(result(false,"窗口截图不可用："+e.getMessage(),observe(r)));}
    }
    private static double coord(JSONObject a,String k){double v=a.optDouble(k,Double.NaN);if(!Double.isFinite(v)||v<0||v>1)throw new IllegalArgumentException("座標須在 0~1");return v;}
    private boolean risky(String s){return s!=null&&s.trim().matches("(?i)(發送|发送|送出|发表|發表|发布|發布|付款|支付|下單|下单|轉帳|转账|刪除|删除|確認購買|确认购买|send|post|purchase|pay now|delete)");}
    private AccessibilityNodeInfo exact(AccessibilityNodeInfo r,String s){
        List<AccessibilityNodeInfo> matches=r.findAccessibilityNodeInfosByText(s);AccessibilityNodeInfo found=null;
        for(AccessibilityNodeInfo n:matches){if(!n.isVisibleToUser())continue;String t=String.valueOf(n.getText()),d=String.valueOf(n.getContentDescription());if(!s.equals(t)&&!s.equals(d))continue;if(found!=null)return null;found=n;}return found;
    }
    /** 定位用的文字標籤：微信列表行有時只有 contentDescription。 */
    private String labelOf(AccessibilityNodeInfo n){
        if(n==null)return "";
        String t=n.getText()==null?"":n.getText().toString();
        if(t.trim().isEmpty())t=n.getContentDescription()==null?"":n.getContentDescription().toString();
        return t;
    }
    private int topOf(AccessibilityNodeInfo n){Rect b=new Rect();n.getBoundsInScreen(b);return b.top;}
    /**
     * 嚴格相等找不到時的兜底定位。微信聊天列表那一行的可見文字是
     * 「名字 + 時間 + 最後一條摘要」，所以 exact() 永遠回 null，
     * 表現就是機主說的「點進對話點不動」。
     * 只取目標 App 自己的控件、跳過輸入框與危險字、同文字取最上面那個。
     */
    private AccessibilityNodeInfo fuzzyLocate(AccessibilityNodeInfo r,String s,String[] note){
        List<AccessibilityNodeInfo> all=r.findAccessibilityNodeInfosByText(s);
        if(all==null||all.isEmpty())return null;
        LinkedHashMap<String,AccessibilityNodeInfo> keep=new LinkedHashMap<>();
        for(AccessibilityNodeInfo n:all){
            if(n==null||!n.isVisibleToUser()||n.isEditable()||n.isPassword())continue;
            if(!belongsToTarget(n))continue;
            String t=TapMatch.norm(labelOf(n));
            if(t.isEmpty()||TapMatch.risky(t))continue;
            AccessibilityNodeInfo old=keep.get(t);
            if(old==null||topOf(n)<topOf(old))keep.put(t,n);
        }
        if(keep.isEmpty())return null;
        String[] texts=keep.keySet().toArray(new String[0]);
        List<AccessibilityNodeInfo> nodes=new ArrayList<>(keep.values());
        int idx=TapMatch.choose(s,texts);
        if(idx==TapMatch.AMBIGUOUS){if(note!=null)note[0]="畫面裡有幾個都含「"+s+"」的文字，分不清要點哪個";return null;}
        if(idx<0){if(note!=null)note[0]="沒有可點擊的控件含「"+s+"」";return null;}
        if(note!=null)note[0]="按「"+texts[idx]+"」定位";
        return nodes.get(idx);
    }
    private boolean editable(AccessibilityNodeInfo n){
        return n!=null&&n.isVisibleToUser()&&n.isEnabled()&&n.isEditable()&&!n.isPassword()&&belongsToTarget(n);
    }
    private boolean matchesHint(AccessibilityNodeInfo n,String hint){
        return hint.isEmpty()||hint.equals(String.valueOf(n.getHintText()))||hint.equals(String.valueOf(n.getText()))||hint.equals(String.valueOf(n.getContentDescription()))||hint.equals(n.getViewIdResourceName());
    }
    private void findInputs(AccessibilityNodeInfo n,String hint,List<AccessibilityNodeInfo> found,int depth,int[] count){
        if(n==null||depth>30||++count[0]>1000)return;
        if(editable(n)&&matchesHint(n,hint))found.add(n);
        for(int i=0;i<n.getChildCount();i++)findInputs(n.getChild(i),hint,found,depth+1,count);
    }
    private AccessibilityNodeInfo chooseInput(AccessibilityNodeInfo r,String hint){
        AccessibilityNodeInfo current=input(r);
        if(current!=null&&matchesHint(current,hint))return current;
        List<AccessibilityNodeInfo> found=new ArrayList<>();
        findInputs(r,hint,found,0,new int[]{0});
        return found.size()==1?found.get(0):null;
    }
    private boolean genericBox(String hint){
        return hint.matches("輸入框|输入框|對話框|对话框|聊天框|輸入|输入");
    }
    private void focusInput(long g,AccessibilityNodeInfo r,String hint,Consumer<JSONObject> cb,Consumer<AccessibilityNodeInfo> next){
        if(g!=generation){cb.accept(result(false,"任務已停止",""));return;}
        if(genericBox(hint))hint="";
        final String wanted=hint;
        AccessibilityNodeInfo node=chooseInput(r,wanted);
        if(node==null){finish(g,cb,false,"找不到唯一可用的输入框，请指定提示文字或先点击目标输入框");return;}
        AccessibilityNodeInfo current=input(r);
        if(current!=null&&current.equals(node)){next.accept(current);return;}
        final int window=r.getWindowId();
        node.performAction(AccessibilityNodeInfo.ACTION_FOCUS);
        h.postDelayed(()->{
            if(g!=generation){cb.accept(result(false,"任務已停止",""));return;}
            AccessibilityNodeInfo updated=root();
            if(updated==null||updated.getWindowId()!=window){finish(g,cb,false,"输入框所在窗口已变化，请重新观察");return;}
            AccessibilityNodeInfo f=input(updated);
            if(f!=null&&matchesHint(f,wanted)){next.accept(f);return;}
            AccessibilityNodeInfo candidate=chooseInput(updated,wanted);
            if(candidate==null){finish(g,cb,false,"找不到唯一可用的输入框");return;}
            Rect b=new Rect(), bounds=new Rect();candidate.getBoundsInScreen(b);updated.getBoundsInScreen(bounds);
            if(b.isEmpty()||!bounds.contains(b.centerX(),b.centerY())||dangerousAt(updated,b.centerX(),b.centerY(),0)){
                finish(g,cb,false,"输入框位置不安全或不可见");return;
            }
            Path path=new Path();path.moveTo(b.centerX(),b.centerY());
            GestureDescription gesture=new GestureDescription.Builder().addStroke(new GestureDescription.StrokeDescription(path,0,80)).build();
            boolean accepted=dispatchGesture(gesture,new GestureResultCallback(){
                @Override public void onCompleted(GestureDescription gd){
                    h.postDelayed(()->{
                        if(g!=generation){cb.accept(result(false,"任務已停止",""));return;}
                        AccessibilityNodeInfo after=root();
                        AccessibilityNodeInfo focused=after==null?null:input(after);
                        if(after==null||after.getWindowId()!=window||focused==null||!matchesHint(focused,wanted)){
                            finish(g,cb,false,"点击后未取得输入框焦點，请重新观察");return;
                        }
                        next.accept(focused);
                    },500);
                }
                @Override public void onCancelled(GestureDescription gd){finish(g,cb,false,"输入框点击手势被取消");}
            },h);
            if(!accepted)finish(g,cb,false,"Android 拒绝输入框点击");
        },350);
    }
    private void writeFocused(long g,AccessibilityNodeInfo f,String t,Consumer<JSONObject> cb){
        if(g!=generation){cb.accept(result(false,"任務已停止",""));return;}
        AccessibilityNodeInfo r=root();
        AccessibilityNodeInfo active=r==null?null:input(r);
        if(active==null||!active.equals(f)){finish(g,cb,false,"输入框焦點已变化");return;}
        final int window=r.getWindowId();
        Bundle b=new Bundle();b.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE,t);
        if(!active.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT,b)){finish(g,cb,false,"Android 未接受输入动作");return;}
        h.postDelayed(()->{
            if(g!=generation){cb.accept(result(false,"任务已停止",""));return;}
            AccessibilityNodeInfo updated=root();
            boolean verified=updated!=null&&updated.getWindowId()==window&&hasText(input(updated),t);
            if(verified){draft=t;draftWindow=window;}
            finish(g,cb,verified,verified?"已观察到输入框文字与请求一致":"输入请求已接受，但未确认文字，请重新定位输入框");
        },450);
    }
    private boolean click(AccessibilityNodeInfo n){for(int i=0;n!=null&&i<6;i++,n=n.getParent()){if(n.isClickable()&&n.isEnabled())return n.performAction(AccessibilityNodeInfo.ACTION_CLICK);}return false;}
    private boolean dangerousAt(AccessibilityNodeInfo n,int x,int y,int d){if(n==null||d>30)return false;Rect b=new Rect();n.getBoundsInScreen(b);if(!b.contains(x,y))return false;if(risky(String.valueOf(n.getText()))||risky(String.valueOf(n.getContentDescription())))return true;for(int j=0;j<n.getChildCount();j++)if(dangerousAt(n.getChild(j),x,y,d+1))return true;return false;}
    private AccessibilityNodeInfo input(AccessibilityNodeInfo r){
        AccessibilityNodeInfo f=r.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
        return f!=null&&f.isVisibleToUser()&&f.isEnabled()&&f.isEditable()&&!f.isPassword()?f:null;
    }
    private boolean hasText(AccessibilityNodeInfo n,String text){return n!=null&&n.getText()!=null&&text.contentEquals(n.getText());}
    private int visibleMessages(AccessibilityNodeInfo r,String text){
        int count=0;
        for(AccessibilityNodeInfo n:r.findAccessibilityNodeInfosByText(text)){
            if(n.isVisibleToUser()&&!n.isEditable()&&hasText(n,text))count++;
        }
        return count;
    }
    private void submitSocial(AccessibilityNodeInfo r,JSONObject a,Consumer<JSONObject> cb){
        boolean moments="publish_moments".equals(a.optString("action"));
        boolean wechat="com.tencent.mm".equals(allowed);
        if(!wechat&&(moments||!"com.tencent.mobileqq".equals(allowed))){
            cb.accept(result(false,"此应用没有匹配的消息或朋友圈发布入口",observe(r)));return;
        }
        if(submitted){cb.accept(result(false,"已经点过发送或发布，请查看结果，避免重复提交",observe(r)));return;}
        if(draft.isEmpty()||draftWindow!=r.getWindowId()||!hasText(input(r),draft)){
            cb.accept(result(false,"当前输入框里没有刚核对过的草稿，请重新定位并输入",observe(r)));return;
        }
        if(!moments){
            String recipient=a.optString("recipient").trim();
            AccessibilityNodeInfo title=recipient.isEmpty()?null:exact(r,recipient);
            Rect screen=new Rect(), bounds=new Rect();r.getBoundsInScreen(screen);
            if(title!=null)title.getBoundsInScreen(bounds);
            if(title==null||bounds.isEmpty()||bounds.centerY()>screen.top+screen.height()/4){
                cb.accept(result(false,"聊天标题与指定收件人未匹配，请重新核对当前会话",observe(r)));return;
            }
        }
        String label=a.optString("label").trim();
        String labels=moments?"(?i)(发表|發表|发布|發布|Post)":"(?i)(发送|發送|送出|Send)";
        AccessibilityNodeInfo button=label.matches(labels)?exact(r,label):null;
        if(button==null){cb.accept(result(false,"当前页面没有唯一对应的发送或发布按钮",observe(r)));return;}
        String text=draft;
        int before=visibleMessages(r,text);
        long g=generation;
        if(!click(button)){cb.accept(result(false,"Android 未接受当前按钮的点击，请重新观察",observe(r)));return;}
        submitted=true;busy=true;clearDraft();
        h.postDelayed(()->verifySubmission(g,moments,text,label,before,0,cb),400);
    }
    private void verifySubmission(long g,boolean moments,String text,String label,int before,int attempt,Consumer<JSONObject> cb){
        if(g!=generation){cb.accept(result(false,"任务已停止", ""));return;}
        AccessibilityNodeInfo r=root();
        boolean verified=r!=null&&!hasText(input(r),text)&&visibleMessages(r,text)>before&&(!moments||exact(r,label)==null);
        if(!verified&&attempt<12){
            h.postDelayed(()->verifySubmission(g,moments,text,label,before,attempt+1,cb),450);return;
        }
        busy=false;
        cb.accept(json("ok",verified,"submitted",true,"verified",verified,
                "why",verified?(moments?"已在朋友圈看到刚发布的内容":"已在会话中看到刚发出的消息"):"已点击提交，应用未显示可核实的结果，请先查看，避免重复发送",
                "screen",r==null?"":observe(r)));
    }
    private static final class ReviewRow {
        final String speaker,text;final Rect bounds;
        ReviewRow(String speaker,String text,Rect bounds){this.speaker=speaker;this.text=text;this.bounds=new Rect(bounds);}
    }
    private static boolean reviewTime(String text){
        return text.matches("(?i)(?:今天|昨天|前天|星期[一二三四五六日天]|周[一二三四五六日天]|\\d{1,4}[-年/\\.]\\d{1,2}(?:[-月/\\.]\\d{1,2}日?)?)[ \\t]*(?:(?:上午|下午|晚上|凌晨)?\\s*\\d{1,2}:\\d{2})?")
            ||text.matches("(?i)(?:上午|下午|晚上|凌晨)?\\s*\\d{1,2}:\\d{2}(?:\\s*(?:AM|PM))?");
    }
    private String reviewSide(Rect screen,Rect b){
        return ChatReviewGeometry.speaker((b.left-screen.left)/(double)Math.max(1,screen.width()),(b.right-screen.left)/(double)Math.max(1,screen.width()));
    }
    private void collectReviewAvatars(AccessibilityNodeInfo n,Rect screen,int top,int bottom,List<Rect> avatars,int depth,int[] count){
        if(n==null||depth>28||++count[0]>1000||avatars.size()>=80||!belongsToTarget(n))return;
        if(n.isVisibleToUser()){
            String id=String.valueOf(n.getViewIdResourceName()).toLowerCase(Locale.ROOT);
            String desc=String.valueOf(n.getContentDescription());
            Rect b=new Rect();n.getBoundsInScreen(b);
            boolean named=id.matches(".*(?:avatar|head_icon|headimage|head_img).*")||desc.matches("(?i).*(头像|頭像|avatar)$");
            if(named&&b.centerY()>top&&b.centerY()<bottom&&b.width()>screen.width()*.035&&b.width()<screen.width()*.20
                &&b.height()>=b.width()*.65&&b.height()<=b.width()*1.45
                &&(b.right<screen.left+screen.width()*.23||b.left>screen.right-screen.width()*.23))avatars.add(b);
        }
        for(int i=0;i<n.getChildCount();i++)collectReviewAvatars(n.getChild(i),screen,top,bottom,avatars,depth+1,count);
    }
    private String avatarSide(Rect screen,Rect bubble,List<Rect> avatars){
        String side="unknown";
        for(Rect avatar:avatars){
            // Avatars align with the beginning of a message, not with an adjacent row.
            if(Math.abs(avatar.top-bubble.top)>Math.max(6,avatar.height()/2))continue;
            String candidate=avatar.centerX()<screen.centerX()?"other":"owner";
            if(!"unknown".equals(side)&&!side.equals(candidate))return "unknown";
            side=candidate;
        }
        return side;
    }
    private void collectReviewRows(AccessibilityNodeInfo n,Rect screen,int top,int bottom,List<ReviewRow> rows,List<Rect> avatars,int depth,int[] count){
        if(n==null||depth>28||++count[0]>1000||rows.size()>=100||!belongsToTarget(n))return;
        if(n.isVisibleToUser()&&!n.isPassword()&&!n.isEditable()){
            Rect b=new Rect();n.getBoundsInScreen(b);
            String text=n.getText()==null?"":n.getText().toString().trim();
            String id=String.valueOf(n.getViewIdResourceName()).toLowerCase(Locale.ROOT);
            String cls=String.valueOf(n.getClassName()).toLowerCase(Locale.ROOT);
            if(text.isEmpty()&&n.getChildCount()==0&&!cls.contains("image")&&!cls.contains("button"))
                text=n.getContentDescription()==null?"":n.getContentDescription().toString().trim();
            boolean control=cls.contains("edittext")||cls.contains("button")||String.valueOf(n.getContentDescription()).matches("(?i).*(头像|頭像|avatar)$")||id.matches(".*(?:avatar|head_icon|headimage|toolbar|title_bar|input[_]?box).*");
            if(!control&&!text.isEmpty()&&!b.isEmpty()&&b.centerY()>top&&b.centerY()<bottom
                &&!text.matches("^(?:以下是新消息|以下为新消息|查看更多消息|查看更多|点击加载更多|按住说话|按住 说话)$")){
                String speaker=reviewTime(text)&&"unknown".equals(reviewSide(screen,b))?"time":reviewSide(screen,b);
                // For multiline content, a tight bubble container can provide a
                // clearer edge than the inner text node. Never use a whole row,
                // a contradictory ancestor, or invent a sender when uncertain.
                if("unknown".equals(speaker)){
                    AccessibilityNodeInfo parent=n.getParent();
                    for(int i=0;parent!=null&&i<3;i++,parent=parent.getParent()){
                        Rect pb=new Rect();parent.getBoundsInScreen(pb);
                        if(pb.isEmpty()||pb.height()>b.height()+screen.height()/12||pb.width()>screen.width()*.84)break;
                        String side=reviewSide(screen,pb);
                        if(!"unknown".equals(side)){speaker=side;break;}
                    }
                }
                if(!"time".equals(speaker)){
                    String avatar=avatarSide(screen,b,avatars);
                    if("unknown".equals(speaker))speaker=avatar;
                    else if(!"unknown".equals(avatar)&&!avatar.equals(speaker))speaker="unknown";
                }
                String value=text.substring(0,Math.min(800,text.length()));
                boolean duplicate=false;
                for(ReviewRow prior:rows)if(prior.text.equals(value)&&Rect.intersects(prior.bounds,b)
                    &&Math.abs(prior.bounds.centerY()-b.centerY())<Math.max(8,b.height()/2)){duplicate=true;break;}
                if(!duplicate)rows.add(new ReviewRow(speaker,value,b));
            }
        }
        for(int i=0;i<n.getChildCount();i++)collectReviewRows(n.getChild(i),screen,top,bottom,rows,avatars,depth+1,count);
    }
    private JSONObject reviewConversation(AccessibilityNodeInfo root,Rect screen,Rect title,Rect editor){
        List<ReviewRow> rows=new ArrayList<>();
        // Read only the conversation viewport between verified title and composer.
        // Never include draft text, contact-list rows, title, or navigation controls.
        int top=Math.max(title.bottom,screen.top+screen.height()/14);
        List<Rect> avatars=new ArrayList<>();
        collectReviewAvatars(root,screen,top,editor.top,avatars,0,new int[]{0});
        collectReviewRows(root,screen,top,editor.top,rows,avatars,0,new int[]{0});
        rows.sort(Comparator.comparingInt((ReviewRow row)->row.bounds.centerY()).thenComparingInt(row->row.bounds.left));
        JSONArray messages=new JSONArray();
        int chars=0;
        for(ReviewRow row:rows){if(chars+row.text.length()>12000)break;messages.put(json("speaker",row.speaker,"text",row.text));chars+=row.text.length();}
        observedAt=SystemClock.elapsedRealtime();until=observedAt+180000;
        return json("ok",true,"why","已核实授权会话","messages",messages);
    }
    void request(JSONObject a,Consumer<JSONObject> cb){
        if(busy){cb.accept(result(false,"另一動作尚未結束", ""));return;}
        AccessibilityNodeInfo r=root();if(r==null){cb.accept(result(false,"請先開啟並授權目標 App；受保護或非目標畫面不可操作", ""));return;}
        String action=a.optString("action");
        if(action.equals("check_chat")||action.equals("check_chat_scroll")){
            String recipient=a.optString("recipient").trim();
            AccessibilityNodeInfo title=recipient.isEmpty()?null:exact(r,recipient);
            Rect screen=new Rect(),bounds=new Rect();r.getBoundsInScreen(screen);
            if(title!=null)title.getBoundsInScreen(bounds);
            AccessibilityNodeInfo editor=chooseInput(r,"");
            Rect editorBounds=new Rect();if(editor!=null)editor.getBoundsInScreen(editorBounds);
            if(!("com.tencent.mm".equals(allowed)||"com.tencent.mobileqq".equals(allowed))
                ||title==null||bounds.isEmpty()||bounds.centerY()>screen.top+screen.height()/4||editor==null||editorBounds.centerY()<screen.top+screen.height()/2){
                cb.accept(result(false,"没有核实授权会话标题和聊天输入框，未读取",""));return;
            }
            if(action.equals("check_chat")){cb.accept(reviewConversation(r,screen,bounds,editorBounds));return;}
            // Only scroll the verified conversation upward in history; no text entry or clicks.
            JSONObject swipe=json("action","swipe","startX",0.5,"startY",0.35,"endX",0.5,"endY",0.72,"durationMs",450);
            observe(r);
            request(swipe,ignored->request(json("action","check_chat","recipient",recipient),cb));return;
        }
        if(action.equals("screenshot")||action.equals("inspect")){cb.accept(result(true,"已读取当前控件树",observe(r)));return;}
        if(action.equals("capture_window")){captureWindow(r,cb);return;}
        if(SystemClock.elapsedRealtime()-observedAt>60000||observedAt==0){cb.accept(result(false,"畫面已過期，請重新觀察", ""));return;}
        if(action.equals("send_message")||action.equals("publish_moments")){submitSocial(r,a,cb);return;}
        boolean ok=false;String why="Android 已接受動作";long g=generation;busy=true;
        try{
            switch(action){
                case "focus_input": {focusInput(g,r,a.optString("box").trim(),cb,f->finish(g,cb,true,"已取得焦點"));return;}
                case "tap_text": {String t=a.optString("text").trim();if(t.isEmpty()||risky(t))throw new IllegalArgumentException("此操作需由使用者親手完成");AccessibilityNodeInfo node=exact(r,t);
                    if(node==null||editable(node)){
                        if(editable(node)||chooseInput(r,t)!=null||genericBox(t)){
                            focusInput(g,r,t,cb,f->finish(g,cb,true,"已取得焦點"));return;
                        }
                    }
                    String[] note=new String[1];
                    if(node==null&&!a.optString("match").equals("exact")){
                        node=fuzzyLocate(r,t,note);
                        if(node!=null){why="已用模糊定位（"+note[0]+"），僅為動作回執";}
                        else {
                            busy=false;
                            cb.accept(result(false,"找不到「"+t+"」這個控件："+(note[0]==null?"畫面裡沒有相近的文字":note[0])+"。先 screenshot 重新觀察，或改用 tap_xy",observe(r)));
                            return;
                        }
                    }
                    ok=click(node);
                    if(!ok&&node!=null){
                        Rect b=new Rect();node.getBoundsInScreen(b);Rect window=new Rect();r.getBoundsInScreen(window);
                        if(!b.isEmpty()&&window.contains(b.centerX(),b.centerY())&&!dangerousAt(r,b.centerX(),b.centerY(),0)){
                            Path path=new Path();path.moveTo(b.centerX(),b.centerY());
                            GestureDescription gesture=new GestureDescription.Builder().addStroke(new GestureDescription.StrokeDescription(path,0,80)).build();
                            ok=dispatchGesture(gesture,new GestureResultCallback(){
                                @Override public void onCompleted(GestureDescription gd){h.postDelayed(()->finish(g,cb,true,"已执行文字定位点击"),400);}
                                @Override public void onCancelled(GestureDescription gd){finish(g,cb,false,"点击手势被取消");}
                            },h);
                            if(ok)return;
                        }
                    }
                    break;}
                case "type_text": {clearDraft();String t=a.optString("text");if(t.isEmpty()||t.length()>800)throw new IllegalArgumentException("输入文字为空或过长");
                    AccessibilityNodeInfo f=input(r);
                    if(f!=null)writeFocused(g,f,t,cb);
                    else focusInput(g,r,a.optString("box").trim(),cb,focused->writeFocused(g,focused,t,cb));
                    return;}
                case "back":ok=performGlobalAction(GLOBAL_ACTION_BACK);break;
                case "send_key":throw new IllegalArgumentException("發送或提交請由使用者親手完成");
                case "tap_xy":case "long_press":case "swipe": {
                    DisplayMetrics m=screenMetrics();int w=m.widthPixels,ht=m.heightPixels;
                    boolean sw=action.equals("swipe");float x=(float)(coord(a,sw?"startX":"x")*(w-1)),y=(float)(coord(a,sw?"startY":"y")*(ht-1));
                    Rect bounds=new Rect();r.getBoundsInScreen(bounds);if(!bounds.contains((int)x,(int)y))throw new IllegalArgumentException("座標超出目標畫面");
                    if(!sw&&dangerousAt(r,(int)x,(int)y,0))throw new IllegalArgumentException("此操作需由使用者親手完成");
                    Path path=new Path();path.moveTo(x,y);long dur=action.equals("long_press")?650:80;
                    if(sw){float ex=(float)(coord(a,"endX")*(w-1)),ey=(float)(coord(a,"endY")*(ht-1));if(!bounds.contains((int)ex,(int)ey))throw new IllegalArgumentException("滑動超出目標畫面");path.lineTo(ex,ey);dur=Math.max(180,Math.min(1500,a.optInt("durationMs",400)));}
                    GestureDescription gesture=new GestureDescription.Builder().addStroke(new GestureDescription.StrokeDescription(path,0,dur)).build();
                    ok=dispatchGesture(gesture,new GestureResultCallback(){@Override public void onCompleted(GestureDescription gd){h.postDelayed(()->finish(g,cb,true,"手勢已執行"),350);}@Override public void onCancelled(GestureDescription gd){finish(g,cb,false,"手勢被系統取消");}},h);
                    if(ok)return;break;}
                default:throw new IllegalArgumentException("未知動作");
            }
        }catch(Exception e){busy=false;cb.accept(result(false,String.valueOf(e.getMessage()),""));return;}
        final boolean accepted=ok;final String whyDone=why;h.postDelayed(()->finish(g,cb,accepted,accepted?whyDone:"Android 未接受動作"),350);
    }
}


