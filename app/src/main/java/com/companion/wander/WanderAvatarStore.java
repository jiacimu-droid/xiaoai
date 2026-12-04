package com.companion.wander;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.json.JSONArray;
import org.json.JSONObject;

/** Independent character roster; never modifies city packs, story saves or role identity. */
final class WanderAvatarStore {
    static final String EMBEDDED="wander/hashira-avatars.zip";
    static final String[] IDS={"sanemi","obanai","tengen","giyu","gyomei","muichiro","kyojuro","mitsuri","shinobu"};
    static final String[] LABELS={"不死川实弥","伊黑小芭内","宇髄天元","富冈义勇","悲鸣屿行冥","时透无一郎","炼狱杏寿郎","甘露寺蜜璃","蝴蝶忍"};
    private static final long MAX_MODEL=12L*1024*1024, MAX_TOTAL=64L*1024*1024;
    private final File active, staged, backup;
    WanderAvatarStore(File root){
        active=new File(root,"wander-avatars");
        staged=new File(root,"wander-avatars-stage");
        backup=new File(root,"wander-avatars-backup");
    }
    static boolean known(String id){return id!=null&&Arrays.asList(IDS).contains(id);}
    File model(String id){return known(id)?new File(active,"models/"+id+".glb"):null;}
    void recover() throws IOException {
        if(!active.exists()&&backup.isDirectory()&&!backup.renameTo(active))throw new IOException("无法恢复原人物资源");
    }
    boolean ready(){
        try{
            Map<String,JSONObject> records=readCatalog(active);
            for(String id:IDS){
                File m=model(id);
                if(!m.isFile()||m.length()!=records.get(id).getLong("bytes"))return false;
            }
            return true;
        }catch(Exception e){return false;}
    }
    private static Map<String,JSONObject> readCatalog(File dir)throws Exception{
        File file=new File(dir,"catalog.json");
        if(!file.isFile()||file.length()<2||file.length()>32768)throw new IOException("人物目录无效");
        byte[] bytes=new byte[(int)file.length()];
        try(DataInputStream in=new DataInputStream(new FileInputStream(file))){in.readFully(bytes);}
        JSONObject doc=new JSONObject(new String(bytes,StandardCharsets.UTF_8));
        if(doc.getInt("version")!=1)throw new IOException("人物包版本不符");
        JSONArray models=doc.getJSONArray("models");
        if(models.length()!=IDS.length)throw new IOException("九柱人物不完整");
        Map<String,JSONObject> result=new HashMap<>();
        for(int i=0;i<models.length();i++){
            JSONObject item=models.getJSONObject(i);
            String id=item.getString("id");
            long size=item.getLong("bytes");
            if(!known(id)||result.put(id,item)!=null||size<20||size>MAX_MODEL||
                !item.getString("sha256").matches("[a-f0-9]{64}"))throw new IOException("人物目录记录无效");
        }
        return result;
    }
    private static String digest(File f)throws Exception{
        MessageDigest md=MessageDigest.getInstance("SHA-256");
        try(InputStream in=new BufferedInputStream(new FileInputStream(f))){
            byte[] b=new byte[65536];int n;
            while((n=in.read(b))!=-1)md.update(b,0,n);
        }
        StringBuilder hex=new StringBuilder();
        for(byte b:md.digest())hex.append(Character.forDigit((b&255)>>>4,16)).append(Character.forDigit(b&15,16));
        return hex.toString();
    }
    private static void remove(File dir){
        File[] children=dir.listFiles();
        if(children!=null)for(File f:children)remove(f);
        dir.delete();
    }
    void install(InputStream source)throws Exception{
        recover();remove(staged);
        if(!staged.mkdirs()||!new File(staged,"models").mkdir())throw new IOException("无法准备人物目录");
        try{
            Set<String> allowed=new HashSet<>(),seen=new HashSet<>();
            allowed.add("catalog.json");
            for(String id:IDS)allowed.add("models/"+id+".glb");
            long total=0;int entries=0;
            try(ZipInputStream in=new ZipInputStream(new BufferedInputStream(source))){
                ZipEntry entry;byte[] buf=new byte[65536];
                while((entry=in.getNextEntry())!=null){
                    String path=entry.getName();
                    if(++entries>IDS.length+2)throw new IOException("人物包文件过多");
                    if(entry.isDirectory()&&path.equals("models/"))continue;
                    if(!allowed.contains(path)||!seen.add(path))throw new IOException("人物包包含无效或重复文件");
                    long cap=path.equals("catalog.json")?32768:MAX_MODEL;
                    long size=0;int n;
                    try(OutputStream out=new BufferedOutputStream(new FileOutputStream(new File(staged,path)))){
                        while((n=in.read(buf))!=-1){
                            size+=n;total+=n;
                            if(size>cap||total>MAX_TOTAL)throw new IOException("人物包过大");
                            out.write(buf,0,n);
                        }
                    }
                    in.closeEntry();
                }
            }
            if(!seen.equals(allowed))throw new IOException("九柱文件不完整");
            Map<String,JSONObject> catalog=readCatalog(staged);
            for(String id:IDS){
                File model=new File(staged,"models/"+id+".glb");
                JSONObject item=catalog.get(id);
                if(model.length()!=item.getLong("bytes")||!digest(model).equals(item.getString("sha256"))||
                    !WanderPackStore.validModel(model))throw new IOException("人物模型校验失败");
            }
            remove(backup);
            if(active.exists()&&!active.renameTo(backup))throw new IOException("无法备份原人物");
            if(!staged.renameTo(active)){backup.renameTo(active);throw new IOException("无法保存人物包");}
            remove(backup);
        }finally{remove(staged);}
    }
    /** Use the exact catalog IDs, never paths or transforms provided by imported JSON. */
    static JSONObject select(JSONObject manifest,String player,String companion)throws Exception{
        JSONObject actors=manifest.getJSONObject("actors");
        String[] roles={"player","companion"},ids={player,companion};
        for(int i=0;i<roles.length;i++){
            if(!known(ids[i]))continue;
            JSONObject clips=new JSONObject().put("idle","idle").put("walk","walk").put("run","run");
            JSONObject model=new JSONObject().put("url","avatars/"+ids[i]+".glb")
                .put("scale",1).put("yawOffset",0).put("clips",clips).put("customAvatar",true);
            actors.put(roles[i],model);
        }
        return manifest;
    }
}
