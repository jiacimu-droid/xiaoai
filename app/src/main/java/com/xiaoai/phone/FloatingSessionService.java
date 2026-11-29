package com.xiaoai.phone;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;

/** Keeps the explicitly enabled overlay session eligible for foreground work.
 * It never records audio itself; existing call controls remain responsible for capture. */
public final class FloatingSessionService extends Service {
    private static final String CHANNEL="xiaoai_floating";
    @Override public IBinder onBind(Intent intent){return null;}
    @Override public int onStartCommand(Intent intent,int flags,int startId){
        NotificationManager nm=getSystemService(NotificationManager.class);
        if(nm==null){stopSelf();return START_NOT_STICKY;}
        nm.createNotificationChannel(new NotificationChannel(CHANNEL,"聊天浮窗",NotificationManager.IMPORTANCE_LOW));
        Intent open=new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi=PendingIntent.getActivity(this,723,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification n=new Notification.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.ic_dialog_email)
            .setContentTitle("小愛機聊天浮窗已開啟").setContentText("點此回到小愛機，可在設定關閉浮窗")
            .setContentIntent(pi).setOngoing(true).build();
        int type=0;
        if(Build.VERSION.SDK_INT>=34)type|=ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE;
        if(Build.VERSION.SDK_INT>=30&&checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED)
            type|=ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE;
        try{
            if(Build.VERSION.SDK_INT>=30)startForeground(723,n,type);else startForeground(723,n);
        }catch(SecurityException e){
            // A permission may have been revoked or the Activity may have lost eligibility.
            try{if(Build.VERSION.SDK_INT>=34)startForeground(723,n,ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);else if(Build.VERSION.SDK_INT>=30)startForeground(723,n,0);else startForeground(723,n);}
            catch(RuntimeException failure){stopSelf();}
        }catch(RuntimeException e){stopSelf();}
        return START_NOT_STICKY;
    }
}
