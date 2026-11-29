package com.xiaoai.phone;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import org.json.JSONObject;

/** A user-enabled system overlay. Moves the existing WebView; never creates a second session. */
final class FloatingWindow {
    private final Activity host;
    private final FrameLayout home;
    private final WebView web;
    private final WindowManager wm;
    private final SharedPreferences prefs;
    private View attached;
    private WindowManager.LayoutParams params;
    private boolean expanded, background;
    private int ballX=-1, ballY=-1;
    FloatingWindow(Activity host,FrameLayout home,WebView web){
        this.host=host;this.home=home;this.web=web;
        wm=(WindowManager)host.getSystemService(Activity.WINDOW_SERVICE);
        prefs=host.getSharedPreferences("floating_window",Activity.MODE_PRIVATE);
    }
    private boolean enabled(){return prefs.getBoolean("enabled",false);}
    private boolean granted(){return Settings.canDrawOverlays(host);}
    JSONObject status(){return PhoneService.json("ok",true,"enabled",enabled(),"granted",granted());}
    JSONObject toggle(boolean on){
        prefs.edit().putBoolean("enabled",on).apply();
        if(!on){remove();host.stopService(new Intent(host,FloatingSessionService.class));return PhoneService.json("ok",true,"why","浮窗已關閉");}
        if(!granted()){
            try{host.startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,Uri.parse("package:"+host.getPackageName())));}
            catch(RuntimeException e){return PhoneService.json("ok",false,"why","請在系統設定允許小愛機顯示在其他應用上層");}
            return PhoneService.json("ok",true,"why","請允許顯示在其他應用上層，回到小愛機後生效"); 
        }
        refreshService();return PhoneService.json("ok",true,"why","已開啟，切換到其他 App 即可看到浮球");
    }
    void refreshService(){
        if(!enabled()||!granted())return;
        try{host.startForegroundService(new Intent(host,FloatingSessionService.class));}
        catch(RuntimeException e){android.util.Log.w("XiaoAiFloating","Foreground service unavailable",e);}
    }
    void onResume(){background=false;remove();if(enabled()&&granted())refreshService();else host.stopService(new Intent(host,FloatingSessionService.class));}
    void onBackground(){background=true;if(enabled()&&granted())showBall();}
    void onConfigurationChanged(){if(!background||attached==null)return;boolean wasExpanded=expanded;remove();if(wasExpanded)showPanel();else showBall();}
    void close(){background=false;remove();host.stopService(new Intent(host,FloatingSessionService.class));}
    private int dp(float n){return Math.round(n*host.getResources().getDisplayMetrics().density);}
    private int width(){return host.getResources().getDisplayMetrics().widthPixels;}
    private int height(){return host.getResources().getDisplayMetrics().heightPixels;}
    private int clamp(int n,int max){return Math.max(0,Math.min(n,Math.max(0,max)));}
    private GradientDrawable bg(int color,int radius){
        GradientDrawable d=new GradientDrawable();d.setColor(color);d.setCornerRadius(dp(radius));return d;
    }
    private TextView label(String value,int size){
        TextView v=new TextView(host);v.setText(value);v.setTextSize(size);v.setTextColor(Color.rgb(57,46,65));v.setGravity(Gravity.CENTER);return v;
    }
    private WindowManager.LayoutParams layout(int w,int h,boolean focusable){
        int flags=WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL;
        if(!focusable)flags|=WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE;
        WindowManager.LayoutParams p=new WindowManager.LayoutParams(w,h,WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,flags,PixelFormat.TRANSLUCENT);
        p.gravity=Gravity.TOP|Gravity.LEFT;
        p.softInputMode=WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE;
        return p;
    }
    private void restore(){
        if(web.getParent()==home)return;
        if(web.getParent() instanceof ViewGroup)((ViewGroup)web.getParent()).removeView(web);
        home.addView(web,new FrameLayout.LayoutParams(-1,-1));
    }
    private void remove(){
        if(attached!=null){try{wm.removeViewImmediate(attached);}catch(RuntimeException ignored){}attached=null;}
        restore();expanded=false;params=null;
    }
    private boolean add(View v,WindowManager.LayoutParams p,boolean isPanel){
        if(!background||!enabled()||!granted())return false;
        try{wm.addView(v,p);attached=v;params=p;expanded=isPanel;return true;}
        catch(RuntimeException e){android.util.Log.w("XiaoAiFloating","Overlay unavailable",e);return false;}
    }
    private void showBall(){
        if(attached!=null)return;
        int size=dp(50);
        TextView ball=label("愛",20);ball.setContentDescription("開啟小愛機聊天浮窗");
        ball.setBackground(bg(0xfff5dce8,25));ball.setElevation(dp(4));
        WindowManager.LayoutParams p=layout(size,size,false);
        p.x=clamp(ballX<0?width()-size-dp(8):ballX,width()-size);
        p.y=clamp(ballY<0?height()/3:ballY,height()-size-dp(28));
        ball.setOnClickListener(v->{remove();showPanel();});
        ball.setOnTouchListener(new View.OnTouchListener(){
            float sx,sy;int ox,oy;boolean moved;
            @Override public boolean onTouch(View v,MotionEvent e){
                switch(e.getActionMasked()){
                    case MotionEvent.ACTION_DOWN:sx=e.getRawX();sy=e.getRawY();ox=p.x;oy=p.y;moved=false;return true;
                    case MotionEvent.ACTION_MOVE:
                        float dx=e.getRawX()-sx,dy=e.getRawY()-sy;
                        if(Math.abs(dx)+Math.abs(dy)>dp(8))moved=true;
                        if(moved){p.x=clamp(ox+(int)dx,width()-size);p.y=clamp(oy+(int)dy,height()-size-dp(28));try{wm.updateViewLayout(ball,p);}catch(RuntimeException ignored){}}
                        return true;
                    case MotionEvent.ACTION_UP:
                        if(moved){ballX=p.x<width()/2?dp(4):Math.max(0,width()-size-dp(4));ballY=p.y;p.x=ballX;try{wm.updateViewLayout(ball,p);}catch(RuntimeException ignored){}}
                        else v.performClick();return true;
                    case MotionEvent.ACTION_CANCEL:return true;
                    default:return false;
                }
            }
        });
        add(ball,p,false);
    }
    private void showPanel(){
        if(attached!=null||!background||!enabled()||!granted())return;
        int w=Math.min(width()-dp(12),dp(400));
        int h=Math.min(height()-dp(32),Math.max(dp(230),(int)(height()*.75f)));
        if(w<=0||h<=0){showBall();return;}
        LinearLayout panel=new LinearLayout(host);panel.setOrientation(LinearLayout.VERTICAL);
        panel.setBackground(bg(0xfffcf5f8,16));panel.setClipToOutline(true);panel.setElevation(dp(8));
        LinearLayout bar=new LinearLayout(host);bar.setGravity(Gravity.CENTER_VERTICAL);
        TextView title=label("小愛機",13);
        bar.addView(title,new LinearLayout.LayoutParams(0,dp(38),1));
        TextView full=label("全屏",13);bar.addView(full,new LinearLayout.LayoutParams(dp(60),dp(38)));
        TextView minimize=label("收起",13);bar.addView(minimize,new LinearLayout.LayoutParams(dp(60),dp(38)));
        full.setOnClickListener(v->{
            remove();try{host.startActivity(new Intent(host,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT|Intent.FLAG_ACTIVITY_SINGLE_TOP));}catch(RuntimeException e){showBall();}
        });
        minimize.setOnClickListener(v->{remove();showBall();});
        panel.addView(bar,new LinearLayout.LayoutParams(-1,dp(38)));
        if(web.getParent() instanceof ViewGroup)((ViewGroup)web.getParent()).removeView(web);
        panel.addView(web,new LinearLayout.LayoutParams(-1,0,1));
        WindowManager.LayoutParams p=layout(w,h,true);p.x=(width()-w)/2;p.y=Math.max(0,(height()-h)/3);
        if(!add(panel,p,true)){restore();showBall();}
    }
}
