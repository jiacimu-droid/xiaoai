package com.companion.wander;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;
import java.lang.ref.WeakReference;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.function.Consumer;
import org.json.JSONObject;

/** Only the live same-app MainActivity can answer. API keys stay in its existing role host. */
public final class WanderRolePort {
    private static WeakReference<WebView> main = new WeakReference<>(null);
    private static final Map<String,Pending> active = new HashMap<>();
    private final Handler timer = new Handler(Looper.getMainLooper());
    private boolean closed;
    private boolean foreground=true;
    private final String portId=UUID.randomUUID().toString();
    private static final class Pending {
        final WanderRolePort owner; final int id; final Consumer<JSONObject> reply; final boolean mouthSync;
        Pending(WanderRolePort owner,int id,Consumer<JSONObject> reply,boolean mouthSync){
            this.owner=owner;this.id=id;this.reply=reply;this.mouthSync=mouthSync;
        }
    }
    private final boolean hashiraAvailable;
    private final String hashiraCompanion;

    public WanderRolePort(Context unused, boolean hashiraAvailable, String companion) {
        this.hashiraAvailable = hashiraAvailable;
        hashiraCompanion = hashiraAvailable && WanderAvatarStore.known(companion) ? companion : "";
    }
    public static void bindHost(WebView view){main=new WeakReference<>(view);}
    public static void unbindHost(WebView view){if(main.get()==view)main.clear();}
    private static void answer(Pending p,JSONObject data){
        if(p==null||p.owner.closed)return;
        try {data.put("id",p.id);p.reply.accept(data);}catch(Exception ignored){}
    }
    private static JSONObject error(String text){
        JSONObject j=new JSONObject();try{j.put("error",text);}catch(Exception ignored){}return j;
    }
    public void request(JSONObject data,Consumer<JSONObject> reply){
        int id=data.optInt("id");if(id<=0||closed)return;
        Pending pending=new Pending(this,id,reply,"listen".equals(data.optString("type"))&&data.optBoolean("mouthSync",false));
        final WebView view=main.get();
        String type=data.optString("type");
        if(!"roster".equals(type)&&!"choose".equals(type)&&!"remember".equals(type)&&!"listen".equals(type)&&!"stopVoice".equals(type)
           &&!"gameChat".equals(type)&&!"gameModels".equals(type)&&!"setGameModel".equals(type))return;
        final String interaction=data.optString("interaction");
        final boolean duetChoice="choose".equals(type)&&"riverduet".equals(interaction);
        final boolean listenChoice="choose".equals(type)&&"homeListen".equals(interaction);
        final boolean mealChoice="choose".equals(type)&&"homeMeal".equals(interaction);
        final boolean teaChoice="choose".equals(type)&&"tea".equals(interaction);
        final boolean eastChoice="choose".equals(type)&&"east".equals(interaction);
        final boolean arcadeChoice="choose".equals(type)&&"arcade".equals(interaction);
        final boolean southChoice="choose".equals(type)&&"southlights".equals(interaction);
        final boolean foregroundOnly=duetChoice||listenChoice||mealChoice||teaChoice||eastChoice||arcadeChoice||southChoice||"listen".equals(type)||"gameChat".equals(type)||"gameModels".equals(type)||"setGameModel".equals(type);
        final String paused=duetChoice?"游戏不在前台，河畔短舞邀请已取消":listenChoice?"游戏不在前台，小屋共听邀请已取消":mealChoice?"游戏不在前台，小屋吃饭邀请已取消":teaChoice?"游戏不在前台，茶间邀请已取消":eastChoice?"游戏不在前台，东广场邀请已取消":arcadeChoice?"游戏不在前台，街机选择已取消":southChoice?"游戏不在前台，南街接线已取消":"游戏不在前台，字幕还在";
        if(foregroundOnly&&!foreground){answer(pending,error(paused));return;}
        if(view==null || active.size()>=4){answer(pending,error("请从小爱机桌面的《与你漫游》入口打开"));return;}
        String ticket=UUID.randomUUID().toString();active.put(ticket,pending);
        try {data.put("portId",portId).put("voiceForeground",foreground)
                 .put("hashiraAvailable",hashiraAvailable).put("hashiraCompanion",hashiraCompanion);}catch(Exception e){active.remove(ticket);answer(pending,error("游戏会话无效"));return;}
        String request=JSONObject.quote(data.toString()),token=JSONObject.quote(ticket);
        view.post(()->{
            if(closed||main.get()!=view)return;
            if(foregroundOnly&&!foreground){
                answer(active.remove(ticket),error(paused));return;
            }
            view.evaluateJavascript("window.__wanderRoleTurn?.("+token+","+request+")",null);
        });
        boolean audio="listen".equals(type);
        timer.postDelayed(()->answer(active.remove(ticket),error(audio?"声音没能及时播放，字幕还在":"角色本轮没有及时回应，未执行动作")),audio?56000:21000);
    }
    public static void receive(JSONObject event){
        JSONObject result=event.optJSONObject("result");
        String ticket=event.optString("ticket");
        if(result==null||ticket.length()!=36)return;
        if("voiceLevel".equals(result.optString("kind"))){
            Pending pending=active.get(ticket);
            long ms=result.optLong("ms",-1);
            double level=result.optDouble("level",-1);
            if(pending!=null&&pending.mouthSync&&pending.owner.foreground&&ms>=0&&ms<=60000&&level>=0&&level<=1)
                answer(pending,result);
            return;
        }
        answer(active.remove(ticket),result);
    }
    public void setForeground(boolean visible){
        if(closed||foreground==visible)return;
        foreground=visible;
        if(!visible)stopHostVoice();
    }
    private void stopHostVoice(){
        WebView view=main.get();
        if(view==null)return;
        String target=JSONObject.quote(portId);
        view.post(()->{if(main.get()==view)view.evaluateJavascript("window.__wanderVoiceLeave?.("+target+")",null);});
    }
    public void close(){
        if(closed)return;
        stopHostVoice();
        closed=true;
        active.entrySet().removeIf(e->e.getValue().owner==this);
        timer.removeCallbacksAndMessages(null);
    }
}
