package com.companion.wander;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.json.JSONArray;
import org.json.JSONObject;

/** A local transaction per resource slot. No Android paths, preferences, or save storage. */
final class WanderPackStore {
    interface Source { InputStream open() throws IOException; }
    private static final int MIB=1024*1024;
    private static final String STAMP=".wander-bundle-stamp";
    private final File active, backup, staged;

    WanderPackStore(File directory, boolean bundled) {
        // Keep the legacy installed pack verbatim; earlier app versions used the
        // same directory for manually imported and originally bundled packs.
        String prefix=bundled?"wander-bundled":"wander-local";
        active=new File(directory,prefix+"-pack");
        backup=new File(directory,prefix+"-backup");
        staged=new File(directory,prefix+"-stage");
    }
    File directory(){return active;}
    boolean exists(){return new File(active,"manifest.json").isFile();}
    // A public update may retain a pack the owner previously installed.
    // Check its entry points and GLB headers before showing it as playable.
    boolean canPlay() {
        File manifest=new File(active,"manifest.json");
        if(!manifest.isFile()||manifest.length()<2||manifest.length()>128*1024)return false;
        try {
            Set<String> models=referencedModels(manifest);
            for(String name:models){
                File file=new File(active,name);
                if(!file.isFile()||file.length()<20||file.length()>30*MIB)return false;
                try(DataInputStream header=new DataInputStream(new FileInputStream(file))){
                    if(header.readInt()!=0x676c5446||Integer.reverseBytes(header.readInt())!=2||
                        Integer.toUnsignedLong(Integer.reverseBytes(header.readInt()))!=file.length())return false;
                }
            }
            return true;
        } catch(Exception invalid){return false;}
    }

    void recover() throws IOException {
        if(!active.exists()&&backup.isDirectory()&&!backup.renameTo(active))throw new IOException("无法恢复原资源");
    }

    private boolean isCurrent(String stamp){
        if(stamp==null||!canPlay())return false;
        try(DataInputStream in=new DataInputStream(new FileInputStream(new File(active,STAMP)))) {
            return stamp.equals(in.readUTF());
        }catch(IOException absent){return false;}
    }

    void importPack(InputStream input) throws Exception {install(input,null);}

    void ensureBundle(Source source,String stamp) throws Exception {
        recover();
        if(isCurrent(stamp))return;
        try(InputStream input=source.open()){install(input,stamp);}
    }

    private static boolean modelPath(String s) { return s.matches("models/[A-Za-z0-9_-]{1,64}\\.glb"); }
    static boolean isPackFile(String s) { return s.equals("manifest.json") || modelPath(s); }
    static boolean validModel(File path) throws Exception {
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
        JSONObject appearance=json.optJSONObject("appearance");
        if(appearance!=null&&appearance.has("residents")){
            JSONArray residents=appearance.optJSONArray("residents");
            if(residents==null||residents.length()!=4)throw new IOException("居民资源清单不完整");
            Set<String> expected=new HashSet<>(Arrays.asList("xiaohua","xiaoyan","ximen","yeyan"));
            for(int i=0;i<residents.length();i++){
                JSONObject resident=residents.getJSONObject(i);
                String id=resident.getString("id"),url=resident.getString("url");
                if(!expected.remove(id)||!url.equals("models/resident-"+id+".glb")||!paths.add(url))
                    throw new IOException("居民模型位置或编号无效");
            }
        }
        for(String p:paths)if(!modelPath(p))throw new IOException("模型位置无效");
        return paths;
    }

    private void install(InputStream source, String stamp) throws Exception {
        recover();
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
            if(stamp!=null) try(DataOutputStream out = new DataOutputStream(new FileOutputStream(new File(staged,STAMP)))) {
                out.writeUTF(stamp);
            }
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

}
