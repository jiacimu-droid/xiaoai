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
    private final String portId=UUID.randomUUID().toString();
    private static final class Pending {
        final WanderRolePort owner; final int id; final Consumer<JSONObject> reply;
        Pending(WanderRolePort owner,int id,Consumer<JSONObject> reply){this.owner=owner;this.id=id;this.reply=reply;}
    }
    public WanderRolePort(Context unused){}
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
        Pending pending=new Pending(this,id,reply);
        final WebView view=main.get();
        String type=data.optString("type");
        if(!"roster".equals(type)&&!"choose".equals(type)&&!"remember".equals(type))return;
        if(view==null || active.size()>=4){answer(pending,error("请从小爱机桌面的《与你漫游》入口打开"));return;}
        String ticket=UUID.randomUUID().toString();active.put(ticket,pending);
        try {data.put("portId",portId);}catch(Exception e){answer(pending,error("游戏会话无效"));return;}
        String request=JSONObject.quote(data.toString()),token=JSONObject.quote(ticket);
        view.post(()->{
            if(closed||main.get()!=view)return;
            view.evaluateJavascript("window.__wanderRoleTurn?.("+token+","+request+")",null);
        });
        timer.postDelayed(()->answer(active.remove(ticket),error("角色本轮没有及时回应，未执行动作")),21000);
    }
    public static void receive(JSONObject event){
        JSONObject result=event.optJSONObject("result");
        String ticket=event.optString("ticket");
        if(result==null||ticket.length()!=36)return;
        answer(active.remove(ticket),result);
    }
    public void close(){
        closed=true;
        active.entrySet().removeIf(e->e.getValue().owner==this);
        timer.removeCallbacksAndMessages(null);
    }
}
