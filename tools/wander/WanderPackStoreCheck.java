package com.companion.wander;

import java.io.*;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.Arrays;
import java.util.zip.*;

/** Desktop regression. Optional arguments are an older local ZIP and a newer bundled ZIP. */
public final class WanderPackStoreCheck {
    private static void expect(boolean condition,String message){
        if(!condition)throw new AssertionError(message);
    }
    private static byte[] sample(String label) throws IOException {
        ByteArrayOutputStream bytes=new ByteArrayOutputStream();
        try(ZipOutputStream zip=new ZipOutputStream(bytes)){
            String manifest="{\"version\":1,\"name\":\""+label+"\",\"layout\":{\"chunks\":[{\"url\":\"models/sample.glb\"}],\"nodes\":[],\"edges\":[]},\"actors\":{\"player\":{\"url\":\"models/sample.glb\"},\"companion\":{\"url\":\"models/sample.glb\"}}}";
            zip.putNextEntry(new ZipEntry("manifest.json"));zip.write(manifest.getBytes(StandardCharsets.UTF_8));zip.closeEntry();
            byte[] json="{}".getBytes(StandardCharsets.UTF_8);
            byte[] glb=ByteBuffer.allocate(24).order(ByteOrder.LITTLE_ENDIAN).putInt(0x46546c67).putInt(2).putInt(24)
                .putInt(4).putInt(0x4e4f534a).put(json).put((byte)32).put((byte)32).array();
            zip.putNextEntry(new ZipEntry("models/sample.glb"));zip.write(glb);zip.closeEntry();
        }
        return bytes.toByteArray();
    }
    private static byte[] manifest(WanderPackStore slot) throws IOException {
        return Files.readAllBytes(new File(slot.directory(),"manifest.json").toPath());
    }
    public static void main(String[] args) throws Exception {
        Path path=Files.createTempDirectory("wander-pack-slots");
        try{
            File root=path.toFile();
            WanderPackStore local=new WanderPackStore(root,false), bundled=new WanderPackStore(root,true);
            byte[] old=args.length>0?Files.readAllBytes(Path.of(args[0])):sample("old");
            byte[] fresh=args.length>1?Files.readAllBytes(Path.of(args[1])):sample("new");
            byte[] corrupt={1,2,3};
            local.importPack(new ByteArrayInputStream(old));
            byte[] manualBytes=manifest(local);
            bundled.ensureBundle(()->new ByteArrayInputStream(fresh),"2");
            byte[] newBytes=manifest(bundled);
            expect(!Arrays.equals(manualBytes,newBytes),"new world must not reuse old files");
            expect(Arrays.equals(manualBytes,manifest(local)),"legacy local pack preserved byte-for-byte");
            bundled.ensureBundle(()->{throw new AssertionError("unchanged APK must not unpack again");},"2");
            try{
                bundled.ensureBundle(()->new ByteArrayInputStream(corrupt),"3");
                throw new AssertionError("corrupt bundled ZIP accepted");
            }catch(IOException expected){}
            expect(Arrays.equals(newBytes,manifest(bundled)),"bad bundle did not replace previous bundle");
            expect(Arrays.equals(manualBytes,manifest(local)),"bad bundle did not change local pack");
            bundled.ensureBundle(()->new ByteArrayInputStream(sample("upgrade")),"3");
            expect(!Arrays.equals(newBytes,manifest(bundled)),"new APK must refresh bundled slot");
            byte[] upgradedBytes=manifest(bundled);
            try{local.importPack(new ByteArrayInputStream(corrupt));throw new AssertionError("corrupt manual import accepted");}
            catch(IOException expected){}
            expect(Arrays.equals(manualBytes,manifest(local)),"corrupt import overwrote manual pack");
            local.importPack(new ByteArrayInputStream(sample("new local")));
            expect(Arrays.equals(upgradedBytes,manifest(bundled)),"manual import must not change bundle");
            byte[] importedBytes=manifest(local);
            Files.move(local.directory().toPath(),path.resolve("wander-local-backup"));
            local.recover();
            expect(Arrays.equals(importedBytes,manifest(local)),"manual pack recovered after interrupted swap");
            Files.move(bundled.directory().toPath(),path.resolve("wander-bundled-backup"));
            bundled.recover();
            expect(Arrays.equals(upgradedBytes,manifest(bundled)),"bundle recovered after interrupted swap");
            System.out.println("PASS: pack isolation, version refresh, no needless extraction, corrupt rollback and interrupted-swap recovery");
        }finally{
            try(var paths=Files.walk(path)){
                for(Path q:paths.sorted(java.util.Comparator.reverseOrder()).toList())Files.delete(q);
            }
        }
    }
}
