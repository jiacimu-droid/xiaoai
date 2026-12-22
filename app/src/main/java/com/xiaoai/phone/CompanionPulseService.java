package com.xiaoai.phone;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.os.*;
import org.json.JSONArray;
import org.json.JSONObject;

/** User-started native clock. It emits stimuli, never chooses role actions. */
public final class CompanionPulseService extends Service {
    interface Listener {
        void pulse(String role, String session, String pkg, boolean perceptionDue, long revision);
        void changed();
        boolean ready();
    }
    static Listener listener;
    private static CompanionPulseService running;
    private static String role="",shareRole="",pkg="",session="";
    private static boolean enabled=false;
    // Short-lived leases for user-triggered replies, independent of proactive perception.
    private static final java.util.Map<String,Long> replyHolds=new java.util.HashMap<>();
    static boolean hasReplyHold(String id){return replyHolds.getOrDefault(id,0L)>now();}
    private static boolean hasReplyHolds(){replyHolds.values().removeIf(t->t<=now());return !replyHolds.isEmpty();}
    static boolean holdReply(Context c,String id){
        if(id.isEmpty()||id.length()>100)return false;
        replyHolds.put(id,now()+12*60_000L);
        if(update(c))return true;
        replyHolds.remove(id);return false;
    }
    static void releaseReply(Context c,String id){replyHolds.remove(id);update(c);}
    private static String shareFeedback="";
    static boolean isSharing(String r,String s,String p){
        CompanionPulseService service=running;
        return service!=null&&!pkg.isEmpty()&&pkg.equals(p)&&shareRole.equals(r)&&session.equals(s)&&PhoneService.instance!=null
            &&android.provider.Settings.canDrawOverlays(service)&&Notifier.granted(service);
    }
    static void shareFeedback(String text){shareFeedback=text;changed();}
    private static final CompanionPulseClock clock = new CompanionPulseClock();
    private static final String PREFS = "companion_perception";
    private static final long PULSE = CompanionPulseClock.PULSE;
    private static long sleep = 120 * CompanionPulseClock.MINUTE, nextShare, revision;
    // The clock emits a durable-in-process delivery token. Do not lose a pulse
    // merely because a hidden WebView has not executed evaluateJavascript yet.
    private static long pulseSequence, pendingPulse, pendingRevision=-1;
    static long pendingDelivery(String recipient,long version){
        return acceptsPulse(recipient,version)&&pendingRevision==version?pendingPulse:0;
    }
    static void acknowledgePulse(String recipient,long version,long delivery){
        if(delivery>0&&delivery==pendingDelivery(recipient,version)){
            pendingPulse=0;
            if(running!=null){running.releaseDeliveryWake();running.scheduleWake();}
        }
    }
    private static final int ID=724;
    private static final String CHANNEL="xiaoai_perception";
    private final Handler handler=new Handler(Looper.getMainLooper());
    private final Runnable tick=this::tick;
    private long alarmAt=-1, wakeDelivery;
    private PowerManager.WakeLock deliveryWake,replyWake;
    private void refreshReplyWake(){
        if(hasReplyHolds()){
            if(replyWake==null){
                PowerManager pm=getSystemService(PowerManager.class);
                if(pm==null)return;
                replyWake=pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"xiaoai:active-request");
                replyWake.setReferenceCounted(false);
            }
            if(!replyWake.isHeld())replyWake.acquire(12*60_000L);
        }else if(replyWake!=null&&replyWake.isHeld())replyWake.release();
    }

    public static final class WakeReceiver extends BroadcastReceiver {
        @Override public void onReceive(Context c,Intent i){
            CompanionPulseService service=running;
            if(service==null)return;
            service.alarmAt=-1;
            service.handler.removeCallbacks(service.tick);
            service.tick();
        }
    }
    private PendingIntent wakeIntent(){
        return PendingIntent.getBroadcast(this,727,new Intent(this,WakeReceiver.class),
            PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    private void cancelWake(){
        AlarmManager am=getSystemService(AlarmManager.class);
        if(am!=null)am.cancel(wakeIntent());
        alarmAt=-1;
    }
    private void scheduleWake(){
        if(!enabled){cancelWake();return;}
        long t=now();
        long at=listener==null||!listener.ready()||pendingPulse!=0
            ?t+60_000L:Math.max(t+1000L,clock.nextCheckAt(t,System.currentTimeMillis()));
        // Keep an already scheduled earlier technical check, never move it
        // later on every ordinary handler tick while the WebView is busy.
        if(alarmAt>=t&&alarmAt<=at)return;
        AlarmManager am=getSystemService(AlarmManager.class);
        if(am==null)return;
        try{
            am.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP,at,wakeIntent());
            alarmAt=at;
        }catch(RuntimeException e){android.util.Log.w("CompanionPulse","Unable to schedule background wake",e);}
    }
    private void holdDeliveryWake(long delivery){
        if(delivery==0||wakeDelivery==delivery)return;
        releaseDeliveryWake();
        wakeDelivery=delivery;
        PowerManager pm=getSystemService(PowerManager.class);
        if(pm==null)return;
        try{
            deliveryWake=pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"xiaoai:perception-delivery");
            deliveryWake.setReferenceCounted(false);
            // Hold only while a due perception is delivered/processed, not during sleep.
            deliveryWake.acquire(120_000L);
        }catch(RuntimeException e){android.util.Log.w("CompanionPulse","Unable to hold delivery wake",e);}
    }
    private void releaseDeliveryWake(){
        if(deliveryWake!=null&&deliveryWake.isHeld())deliveryWake.release();
        deliveryWake=null;wakeDelivery=0;
    }
    private static long now(){return SystemClock.elapsedRealtime();}
    private static long minutes(JSONObject c,String key,int def,int max){return Math.max(1,Math.min(max,c.optInt(key,def)))*CompanionPulseClock.MINUTE;}
    static JSONObject status(){
        return PhoneService.json("ok",true,"enabled",enabled,"role",role,
            "sleep",sleep/CompanionPulseClock.MINUTE,"awake",enabled&&clock.awake(),"fast",enabled&&clock.fast(),
            "revision",revision,"sharing",!pkg.isEmpty(),"shareRole",shareRole,"pkg",pkg,"session",session,
            "shareFeedback",shareFeedback);
    }
    static boolean perceptionEnabled(){return enabled;}
    static boolean acceptsPulse(String recipient,long version){
        return enabled&&role.equals(recipient)&&revision==version;
    }
    private static void changed(){if(listener!=null)listener.changed();}
    private static boolean update(Context c){
        try{
            if(enabled||!pkg.isEmpty()||hasReplyHolds()){
                if(running!=null){running.refreshNotification();running.refreshReplyWake();running.scheduleWake();}
                else c.startForegroundService(new Intent(c,CompanionPulseService.class));
            }else c.stopService(new Intent(c,CompanionPulseService.class));
            changed();return true;
        }catch(RuntimeException e){pause(c);return false;}
    }
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences(PREFS,MODE_PRIVATE);}
    private static void saveClock(Context c){
        if(!enabled)return;
        long remaining = clock.awake() ? sleep : Math.max(0, clock.nextAt() - now());
        prefs(c).edit().putString("role",role).putLong("interval",sleep)
            .putLong("wakeAt",System.currentTimeMillis()+remaining).apply();
    }
    static void restore(Context c){
        if(enabled)return;
        SharedPreferences saved=prefs(c);
        String recipient=saved.getString("role","");
        if(recipient.isEmpty())return;
        role=recipient;enabled=true;revision++;
        sleep=saved.getLong("interval",120*CompanionPulseClock.MINUTE);
        long remaining=saved.getLong("wakeAt",0)-System.currentTimeMillis();
        clock.reset(sleep,now()+Math.max(0,remaining));
        update(c);
    }
    static boolean configure(Context c,JSONObject cmd){
        boolean on=cmd.optBoolean("enabled");
        String recipient=on?cmd.optString("role"):"";
        long interval=minutes(cmd,"sleep",120,1440);
        if(on&&enabled&&role.equals(recipient)&&sleep==interval)return true;
        enabled=on;role=recipient;sleep=interval;revision++;
        clock.reset(sleep,now()+sleep);
        if(!on)prefs(c).edit().clear().apply();
        boolean ok=update(c);
        if(ok)saveClock(c);
        return ok;
    }
    static boolean adjust(Context context,JSONObject cmd){
        if(!acceptsPulse(cmd.optString("role"),cmd.optLong("revision",-1)))return false;
        long t=now();
        switch(cmd.optString("mode")){
            case "deadline":
                JSONArray values=cmd.optJSONArray("times");
                long[] times=new long[values==null?0:Math.min(16,values.length())];
                for(int i=0;i<times.length;i++)times[i]=values.optLong(i,0);
                clock.setDeadlines(times);
                if(running!=null)running.scheduleWake();
                return true;
            case "wake": clock.wake(t);break;
            case "keep": clock.keep(t);break;
            case "sleep":
                long again=cmd.has("wakeMinutes")?minutes(cmd,"wakeMinutes",1,1440):0;
                clock.sleep(t,again);break;
            case "normal": clock.continueNormally(t);break;
            case "fast":
                if(!clock.continueFast(t))return false;
                break;
            default:return false;
        }
        saveClock(context);
        if(running!=null)running.scheduleWake();
        changed();
        return true;
    }
    static boolean startShare(Context c,String r,String p){
        shareRole=r;pkg=p;session=java.util.UUID.randomUUID().toString();shareFeedback="等待所选应用画面";nextShare=now();
        return update(c);
    }
    static void stopShare(Context c){pkg="";shareRole="";session="";shareFeedback="";nextShare=0;update(c);}
    static void stopAll(Context c){prefs(c).edit().clear().apply();pause(c);}
    static void pause(Context c){
        enabled=false;role="";pkg="";shareRole="";session="";shareFeedback="";replyHolds.clear();
        revision++;nextShare=0;clock.reset(sleep,0);
        c.stopService(new Intent(c,CompanionPulseService.class));changed();
    }
    @Override public IBinder onBind(Intent i){return null;}
    @Override public int onStartCommand(Intent i,int flags,int id){
        if(i!=null&&"stop".equals(i.getAction())){stopAll(this);stopSelf();return START_NOT_STICKY;}
        if(i!=null&&"stop_share".equals(i.getAction())){stopShare(this);return START_NOT_STICKY;}
        if(listener==null||(!enabled&&pkg.isEmpty()&&!hasReplyHolds())){stopSelf();return START_NOT_STICKY;}
        running=this;
        try{refreshNotification();refreshReplyWake();}catch(RuntimeException e){pause(this);stopSelf();return START_NOT_STICKY;}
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
            .setContentTitle(!pkg.isEmpty()?"小爱机正在共享屏幕":enabled?"小爱机后台感知":"小爱机正在回复")
            .setContentText(!pkg.isEmpty()?"所选应用视觉共享，每5分钟一帧":enabled?"角色按作息醒来":"本次回复完成后自动结束")
            .setContentIntent(open).setOngoing(true);
        if(!pkg.isEmpty())builder.addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel,"结束共享",stopShare).build());
        if(enabled)builder.addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel,"全部停止",stop).build());
        Notification n=builder.build();
        if(Build.VERSION.SDK_INT>=34)startForeground(ID,n,ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);else startForeground(ID,n);
    }
    private void tick(){
        if(listener==null){pause(this);return;}
        long t=now();
        refreshReplyWake();
        if(!pkg.isEmpty()&&(PhoneService.instance==null||!android.provider.Settings.canDrawOverlays(this)||!Notifier.granted(this))){stopShare(this);}
        boolean ready=listener.ready();
        PhoneService phone=PhoneService.instance;
        boolean shareDue=CompanionPulseClock.shareDue(t,nextShare,ready,
            ready&&!pkg.isEmpty()&&t>=nextShare&&phone!=null&&phone.isSharedTargetForeground(pkg));
        boolean wasAwake=clock.awake(), wasFast=clock.fast();
        boolean newDue=ready&&enabled&&clock.poll(t,System.currentTimeMillis());
        if(pendingRevision!=revision){releaseDeliveryWake();pendingPulse=0;pendingRevision=revision;}
        if(newDue&&pendingPulse==0)pendingPulse=++pulseSequence;
        boolean roleDue=ready&&enabled&&pendingPulse!=0;
        if(roleDue)holdDeliveryWake(pendingPulse);
        if(wasAwake!=clock.awake()||wasFast!=clock.fast()){
            saveClock(this);
            changed();
        }
        boolean combined=shareDue&&roleDue&&role.equals(shareRole);
        if(shareDue){
            nextShare=t+PULSE;
            listener.pulse(shareRole,session,pkg,combined,revision);
        }
        if(roleDue&&!combined)listener.pulse(role,"","",true,revision);
        scheduleWake();
        if(enabled||!pkg.isEmpty()||hasReplyHolds())handler.postDelayed(tick,15000L);else stopSelf();
    }
    @Override public void onDestroy(){
        handler.removeCallbacks(tick);
        if(running==this){
            cancelWake();releaseDeliveryWake();
            if(replyWake!=null&&replyWake.isHeld())replyWake.release();
            running=null;
            replyHolds.clear();
            revision++;enabled=false;role="";pkg="";shareRole="";session="";
            clock.reset(sleep,0);
            changed();
        }
        super.onDestroy();
    }
}

