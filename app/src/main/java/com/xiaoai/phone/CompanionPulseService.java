package com.xiaoai.phone;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.os.*;
import org.json.JSONObject;

/** User-started native clock. It emits stimuli, never chooses role actions. */
public final class CompanionPulseService extends Service {
    interface Listener {void pulse(String role,String source,String session,String pkg);void changed();}
    static Listener listener;
    private static CompanionPulseService running;
    private static String role="",shareRole="",pkg="",session="";
    private static boolean enabled=false;
    private static String shareFeedback="";
    static boolean isSharing(String r,String s,String p){
        CompanionPulseService service=running;
        return service!=null&&!pkg.isEmpty()&&pkg.equals(p)&&shareRole.equals(r)&&session.equals(s)&&PhoneService.instance!=null
            &&android.provider.Settings.canDrawOverlays(service)&&Notifier.granted(service);
    }
    static void shareFeedback(String text){shareFeedback=text;changed();}
    private static long sleep=120*60000L,nextWake=0,nextPulse=0,nextShare=0;
    private static boolean awake=false,fast=false;
    // Independent explicit message commitments; normal sleep must not postpone them.
    private static long deadline=0,deadlineRetry=0;
    private static long revision=0;
    private static final long FAST_PULSE=60000L;
    private static final long PULSE=300000L;
    private static final int ID=724;
    private static final String CHANNEL="xiaoai_perception";
    private final Handler handler=new Handler(Looper.getMainLooper());
    private final Runnable tick=this::tick;
    private static long now(){return SystemClock.elapsedRealtime();}
    private static long minutes(JSONObject c,String key,int def,int max){return Math.max(1,Math.min(max,c.optInt(key,def)))*60000L;}
    static JSONObject status(){return PhoneService.json("ok",true,"enabled",enabled,"role",role,"sleep",sleep/60000L,"awake",awake,"fast",fast,"revision",revision,"nextInMinutes",Math.max(0,((awake?nextPulse:nextWake)-now()+59999)/60000),"sharing",!pkg.isEmpty(),"shareRole",shareRole,"pkg",pkg,"session",session,"shareFeedback",shareFeedback);}
    private static void changed(){if(listener!=null)listener.changed();}
    private static boolean update(Context c){
        try{
            if(enabled||!pkg.isEmpty()){
                if(running!=null)running.refreshNotification();
                else c.startForegroundService(new Intent(c,CompanionPulseService.class));
            }else c.stopService(new Intent(c,CompanionPulseService.class));
            changed();return true;
        }catch(RuntimeException e){stopAll(c);return false;}
    }
    static boolean configure(Context c,JSONObject cmd){
        enabled=cmd.optBoolean("enabled");role=enabled?cmd.optString("role"):"";
        sleep=minutes(cmd,"sleep",120,1440);revision++;
        nextWake=now()+sleep;awake=false;fast=false;nextPulse=0;deadline=deadlineRetry=0;
        return update(c);
    }
    /** The clock offers another appraisal, never settles sleep just because time elapsed. */
    static boolean adjust(JSONObject cmd){
        if(!enabled||!role.equals(cmd.optString("role"))||revision!=cmd.optLong("revision",-1))return false;
        long t=now();
        String mode=cmd.optString("mode");
        if("deadline".equals(mode)){deadline=Math.max(0,cmd.optLong("at",0));deadlineRetry=0;return true;}
        if("sleep".equals(mode)){awake=false;fast=false;nextPulse=0;nextWake=t+sleep;}
        else if("normal".equals(mode)||"fast".equals(mode)){
            awake=true;fast="fast".equals(mode);nextPulse=t+(fast?FAST_PULSE:PULSE);
        }else return false;
        changed();return true;
    }
    static boolean startShare(Context c,String r,String p){
        shareRole=r;pkg=p;session=java.util.UUID.randomUUID().toString();shareFeedback="等待所选应用画面";nextShare=now();
        return update(c);
    }
    static void stopShare(Context c){pkg="";shareRole="";session="";shareFeedback="";nextShare=0;update(c);}
    static void stopAll(Context c){enabled=false;role="";pkg="";shareRole="";session="";revision++;awake=false;fast=false;nextWake=nextPulse=nextShare=deadline=deadlineRetry=0;c.stopService(new Intent(c,CompanionPulseService.class));changed();}
    @Override public IBinder onBind(Intent i){return null;}
    @Override public int onStartCommand(Intent i,int flags,int id){
        if(i!=null&&"stop".equals(i.getAction())){stopAll(this);stopSelf();return START_NOT_STICKY;}
        if(i!=null&&"stop_share".equals(i.getAction())){stopShare(this);return START_NOT_STICKY;}
        if(listener==null||(!enabled&&pkg.isEmpty())){stopSelf();return START_NOT_STICKY;}
        running=this;
        try{refreshNotification();}catch(RuntimeException e){stopAll(this);stopSelf();return START_NOT_STICKY;}
        handler.removeCallbacks(tick);handler.post(tick);return START_NOT_STICKY;
    }
    private void refreshNotification(){
        NotificationManager nm=getSystemService(NotificationManager.class);
        if(nm==null)throw new IllegalStateException("Notification service unavailable");
        nm.createNotificationChannel(new NotificationChannel(CHANNEL,"后台感知与屏幕共享",NotificationManager.IMPORTANCE_LOW));
        PendingIntent open=PendingIntent.getActivity(this,724,new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT|Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        PendingIntent stop=PendingIntent.getService(this,725,new Intent(this,CompanionPulseService.class).setAction("stop"),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        PendingIntent stopShare=PendingIntent.getService(this,726,new Intent(this,CompanionPulseService.class).setAction("stop_share"),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder builder=new Notification.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle(pkg.isEmpty()?"小爱机后台感知":"小爱机正在共享屏幕")
            .setContentText(pkg.isEmpty()?"角色按作息醒来":"所选应用视觉共享，每5分钟一帧")
            .setContentIntent(open).setOngoing(true);
        if(!pkg.isEmpty())builder.addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel,"结束共享",stopShare).build());
        if(enabled)builder.addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel,"全部停止",stop).build());
        Notification n=builder.build();
        if(Build.VERSION.SDK_INT>=34)startForeground(ID,n,ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);else startForeground(ID,n);
    }
    private void tick(){
        if(listener==null){stopAll(this);return;}
        long t=now();
        if(!pkg.isEmpty()&&(PhoneService.instance==null||!android.provider.Settings.canDrawOverlays(this)||!Notifier.granted(this))){stopShare(this);}
        boolean shareDue=!pkg.isEmpty()&&t>=nextShare;
        boolean roleDue=false;
        if(enabled){
            if(!awake&&t>=nextWake){awake=true;fast=false;nextPulse=t;changed();}
            if(awake&&t>=nextPulse){roleDue=true;nextPulse=t+(fast?FAST_PULSE:PULSE);}
            if(deadline>0&&System.currentTimeMillis()>=deadline&&t>=deadlineRetry){roleDue=true;deadlineRetry=t+FAST_PULSE;}
        }
        if(shareDue){nextShare=t+PULSE;listener.pulse(shareRole,"screen",session,pkg);}
        if(roleDue&&!(shareDue&&role.equals(shareRole)))listener.pulse(role,"background","","");
        if(enabled||!pkg.isEmpty())handler.postDelayed(tick,15000L);else stopSelf();
    }
    @Override public void onDestroy(){
        handler.removeCallbacks(tick);
        if(running==this){running=null;revision++;deadline=deadlineRetry=0;enabled=false;fast=false;awake=false;role="";pkg="";shareRole="";session="";changed();}
        super.onDestroy();
    }
}
