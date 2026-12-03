package com.xiaoai.phone;

import android.content.Context;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import androidx.webkit.JavaScriptReplyProxy;
import org.json.JSONObject;
import java.io.*;
import java.util.Collections;
import java.util.function.Consumer;

/** Export a local GLB only after the user explicitly opens Android's save dialog. */
public final class WanderModelExport {
    private static final long MAX_BYTES=192L*1024*1024;
    private final Context app;
    private final Handler ui=new Handler(Looper.getMainLooper());
    private File temp;
    private OutputStream out;
    private String session, filename;
    private long expected, written;
    private int nextChunk;
    private boolean choosing;
    public WanderModelExport(Context context){app=context.getApplicationContext();}
    public void bind(WebView view,String origin,boolean mainFrame,Consumer<String> choose){
        if(!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))return;
        WebViewCompat.addWebMessageListener(view,"WanderExportNative",Collections.singleton(origin),
            (v,msg,source,main,reply)->{
                if(main!=mainFrame||!origin.equals(source.toString()))return;
                String id="",requestSession="";
                try{
                    String raw=msg.getData();
                    if(raw==null||raw.length()>180000)throw new IOException("导出分块过大");
                    JSONObject j=new JSONObject(raw);
                    id=j.optString("id");requestSession=j.getString("session");
                    if(!requestSession.matches("[A-Za-z0-9_-]{8,80}"))throw new IOException("无效导出会话");
                    switch(j.getString("action")){
                        case "begin":
                            if(choosing||out!=null)throw new IOException("请先结束上一次导出");
                            clear();
                            expected=j.getLong("size");
                            if(expected<12||expected>MAX_BYTES)throw new IOException("GLB 文件超过导出限制（192 MiB）");
                            filename=j.optString("name","model.glb").replaceAll("[/\\\\\\p{Cntrl}]","_");
                            if(filename.length()>120)filename=filename.substring(0,116);
                            if(!filename.toLowerCase(java.util.Locale.ROOT).endsWith(".glb"))filename+=".glb";
                            session=requestSession;
                            temp=File.createTempFile("wander-model-", ".glb",app.getCacheDir());
                            out=new BufferedOutputStream(new FileOutputStream(temp));
                            break;
                        case "chunk":
                            requireSession(requestSession);
                            if(choosing||out==null||j.getInt("seq")!=nextChunk)throw new IOException("导出分块顺序错误");
                            byte[] bytes=Base64.decode(j.getString("data"),Base64.NO_WRAP);
                            if(bytes.length==0||bytes.length>96*1024||written+bytes.length>expected)throw new IOException("导出长度错误");
                            out.write(bytes);written+=bytes.length;nextChunk++;
                            break;
                        case "finish":
                            requireSession(requestSession);
                            if(choosing||out==null||written!=expected)throw new IOException("GLB 文件尚未传输完整");
                            out.close();out=null;
                            try(RandomAccessFile f=new RandomAccessFile(temp,"r")){
                                if(f.length()!=expected||f.readInt()!=0x676c5446||
                                    Integer.reverseBytes(f.readInt())!=2||
                                    Integer.toUnsignedLong(Integer.reverseBytes(f.readInt()))!=expected)
                                    throw new IOException("GLB 文件头或长度校验失败");
                            }
                            choosing=true;
                            try{choose.accept(filename);}catch(Exception e){choosing=false;throw e;}
                            break;
                        case "cancel":
                            if(requestSession.equals(session)&&!choosing)clear();
                            break;
                        default:throw new IOException("未知导出操作");
                    }
                    respond(reply,id,true,"");
                }catch(Exception e){
                    // A competing session cannot cancel the active user's export.
                    if(!choosing&&requestSession.equals(session))clear();
                    respond(reply,id,false,e.getMessage()==null?"导出失败":e.getMessage());
                }
            });
    }
    private void requireSession(String value)throws IOException{if(!value.equals(session))throw new IOException("导出会话已失效");}
    private void respond(JavaScriptReplyProxy reply,String id,boolean ok,String error){
        try{reply.postMessage(new JSONObject().put("id",id).put("ok",ok).put("error",error).toString());}catch(Exception ignored){}
    }
    public void complete(Uri uri){
        if(!choosing)return;
        choosing=false;
        if(uri==null){clear();notice("已取消模型导出");return;}
        final File input=temp;temp=null;
        if(input==null){clear();notice("模型临时文件不存在");return;}
        clear();
        new Thread(()->{
            try(InputStream src=new BufferedInputStream(new FileInputStream(input));
                OutputStream dest=app.getContentResolver().openOutputStream(uri,"wt")){
                if(dest==null)throw new IOException("无法打开目标文件");
                byte[] buffer=new byte[32768];int n;while((n=src.read(buffer))!=-1)dest.write(buffer,0,n);
                dest.flush();notice("GLB 模型已保存，可导入另一款应用");
            }catch(Exception e){notice("模型导出失败："+e.getMessage());}
            finally{input.delete();}
        },"wander-glb-export").start();
    }
    private void notice(String text){ui.post(()->Toast.makeText(app,text,Toast.LENGTH_LONG).show());}
    private void clear(){
        if(out!=null){try{out.close();}catch(IOException ignored){}out=null;}
        if(temp!=null){temp.delete();temp=null;}
        session=null;filename=null;expected=0;written=0;nextChunk=0;choosing=false;
    }
    public void close(){clear();}
}
