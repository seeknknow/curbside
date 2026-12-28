package com.kennowtech.curbside

import android.app.*
import android.content.*
import android.content.pm.PackageInstaller
import android.content.pm.PackageManager
import java.io.File
import java.net.URL
import java.security.MessageDigest
import java.util.Base64
import javax.net.ssl.HttpsURLConnection

const val releases="https://github.com/seeknknow/curbside/releases"
fun Context.availableVersion()=prefs.getString("androidVersion","").orEmpty().takeIf{
    it.isNotEmpty() && runCatching{newerVersion(it,appVersion)}.getOrDefault(false)
}
fun Context.releaseIntent()=Intent(Intent.ACTION_VIEW,android.net.Uri.parse(releases))
private val updateLock=Any()
val Context.appVersion:String get()=packageManager.getPackageInfo(packageName,0).versionName!!
fun newerVersion(candidate:String,current:String):Boolean{
    fun parts(v:String):List<Int>{
        require(v.matches(Regex("(0|[1-9][0-9]{0,7})([.](0|[1-9][0-9]{0,7})){2}")))
        return v.split('.').map{it.toInt()}
    }
    val a=parts(candidate)
    val b=parts(current)
    return (0..2).firstOrNull{a[it]!=b[it]}?.let{a[it]>b[it]}?:false
}

fun Context.updateStatus(text:String,action:Intent?=null){
    prefs.edit().putString("installStatus",text).apply()
    val nm=getSystemService(NotificationManager::class.java)!!
    if(text.isEmpty()){nm.cancel(601);return}
    if(action==null||!nm.areNotificationsEnabled())return
    nm.createNotificationChannel(NotificationChannel("software","App updates",NotificationManager.IMPORTANCE_DEFAULT))
    val tap=PendingIntent.getActivity(this,601,action,PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    nm.notify(601,Notification.Builder(this,"software").setSmallIcon(R.drawable.notice)
        .setContentTitle("Curbside update").setContentText(text).setAutoCancel(true).setContentIntent(tap).build())
}

class InstallResult:BroadcastReceiver(){
    override fun onReceive(c:Context,intent:Intent){
        when(intent.getIntExtra(PackageInstaller.EXTRA_STATUS,-1)){
            PackageInstaller.STATUS_PENDING_USER_ACTION->{
                val action=intent.getParcelableExtra(Intent.EXTRA_INTENT,Intent::class.java)?:return
                c.updateStatus("Tap to confirm the update in Android.",action)
            }
            PackageInstaller.STATUS_SUCCESS->c.updateStatus("")
            else->c.updateStatus("Update deferred. See GitHub releases or wait for the next automatic check.")
        }
    }
}

fun Context.updateSoftware(version:String,expected:String,manual:Boolean=false)=synchronized(updateLock){
    if(version.isEmpty()||!newerVersion(version,appVersion)){
        updateStatus("")
        return@synchronized
    }
    if(!policy(manual).install){
        val fresh=prefs.getString("notifiedVersion","")!=version
        updateStatus("Curbside $version is available.",if(fresh&&!manual)releaseIntent() else null)
        prefs.edit().putString("notifiedVersion",version).apply()
        return@synchronized
    }
    if(!packageManager.canRequestPackageInstalls()){
        updateStatus("Allow Curbside updates in Android settings.",Intent(this,Main::class.java))
        return@synchronized
    }
    val file=File.createTempFile("curbside-",".apk",cacheDir)
    try{
        require(expected.isNotEmpty())
        val digest=MessageDigest.getInstance("SHA-512")
        val conn=URL(site+"releases/Curbside-"+version+".apk").openConnection() as HttpsURLConnection
        try{
            conn.connectTimeout=10000
            conn.readTimeout=20000
            conn.instanceFollowRedirects=false
            require(conn.responseCode==200)
            conn.inputStream.use{input->file.outputStream().use{out->
                val buf=ByteArray(65536)
                var total=0
                while(true){
                    val n=input.read(buf)
                    if(n<0)break
                    total+=n
                    require(total<=64*1024*1024)
                    digest.update(buf,0,n)
                    out.write(buf,0,n)
                }
            }}
        }finally{conn.disconnect()}
        require(MessageDigest.isEqual(digest.digest(),Base64.getDecoder().decode(expected)))
        val flags=PackageManager.GET_SIGNING_CERTIFICATES
        val old=packageManager.getPackageInfo(packageName,flags)
        val next=requireNotNull(packageManager.getPackageArchiveInfo(file.path,flags))
        require(next.packageName==packageName && next.versionName==version && next.longVersionCode>old.longVersionCode)
        require(next.signingInfo!!.apkContentsSigners.contentEquals(old.signingInfo!!.apkContentsSigners))
        if(!policy(manual).install)return@synchronized
        val installer=packageManager.packageInstaller
        val params=PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
        params.setAppPackageName(packageName)
        params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
        installer.mySessions.filter{it.appPackageName==packageName}.forEach{installer.abandonSession(it.sessionId)}
        val id=installer.createSession(params)
        try{
            installer.openSession(id).use{session->
                session.openWrite("base.apk",0,file.length()).use{out->
                    file.inputStream().use{it.copyTo(out)}
                    session.fsync(out)
                }
                val result=PendingIntent.getBroadcast(this,id,Intent(this,InstallResult::class.java),PendingIntent.FLAG_MUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
                updateStatus("Verified "+version+" · waiting for Android")
                check(policy(manual).install)
                session.commit(result.intentSender)
            }
        }catch(e:Exception){installer.abandonSession(id);throw e}
    }finally{file.delete()}
}
