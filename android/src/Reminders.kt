package com.kennowtech.curbside

import android.app.*
import android.appwidget.*
import android.content.*
import android.graphics.Color
import android.media.AudioAttributes
import android.net.Uri
import android.widget.RemoteViews
import java.time.*

val toneNames=listOf("No sound","Soft Chime","Sunrise","Twin Bell","Local audio file")
fun Context.sound():Uri? {
    val id=prefs.getInt("tone",0)
    if(id==0)return null
    if(id==4){
        val uri=Uri.parse(prefs.getString("custom",""))
        if(uri.scheme=="content"&&runCatching{contentResolver.openAssetFileDescriptor(uri,"r")?.use{true}==true}.getOrDefault(false))return uri
    }
    val name=when(id){2->"rise";3->"bell";else->"chime"}
    return Uri.parse("android.resource://"+packageName+"/raw/"+name)
}
fun Context.openApp()=PendingIntent.getActivity(this,0,Intent(this,Main::class.java),PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
fun Context.sendNotice(kind:String,text:String):Boolean{
    val nm=getSystemService(NotificationManager::class.java)!!
    if(!nm.areNotificationsEnabled())return false
    val sound=sound()
    val channel="curbside-"+sound.toString().hashCode()
    val attrs=AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build()
    val ch=NotificationChannel(channel,"Curbside · "+toneNames[prefs.getInt("tone",0)],NotificationManager.IMPORTANCE_HIGH)
    ch.setSound(sound,attrs)
    return runCatching{
        nm.createNotificationChannel(ch)
        if(nm.getNotificationChannel(channel).importance==NotificationManager.IMPORTANCE_NONE)return false
        val title=if(kind=="cart")"Curbside · tomorrow by 5 AM" else "Bulk booking · tomorrow by noon"
        nm.notify(if(kind=="cart")1 else 2,Notification.Builder(this,channel)
            .setSmallIcon(R.drawable.notice).setContentTitle(title).setContentText(text)
            .setStyle(Notification.BigTextStyle().bigText(text)).setContentIntent(openApp())
            .setAutoCancel(true).setCategory(Notification.CATEGORY_REMINDER).build())
        true
    }.getOrDefault(false)
}
class PickupWidget:AppWidgetProvider(){
    override fun onUpdate(c:Context,m:AppWidgetManager,ids:IntArray){c.refresh(false);c.autoSync()}
}
fun Context.drawWidgets(s:Summary){
    val manager=AppWidgetManager.getInstance(this)
    val ids=manager.getAppWidgetIds(ComponentName(this,PickupWidget::class.java))
    if(ids.isEmpty())return
    val v=RemoteViews(packageName,R.layout.widget)
    val dark=dark()
    val ink=Color.parseColor(if(dark)"#FFFFFF" else "#19344B")
    v.setInt(R.id.card,"setBackgroundResource",if(dark)R.drawable.dark else R.drawable.light)
    v.setImageViewResource(R.id.bins,s.icon)
    v.setTextViewText(R.id.title,s.title)
    v.setTextColor(R.id.title,ink)
    v.setTextColor(R.id.bulk,ink)
    v.setTextColor(R.id.sub,Color.parseColor(if(dark)"#FFDD86" else "#155B61"))
    v.setTextViewText(R.id.sub,s.detail)
    v.setTextViewText(R.id.bulk,s.bulkLabel+if(s.booking!=null)"\n"+s.book else "")
    v.setTextViewText(R.id.version,"ⓘ "+appVersion)
    v.setTextColor(R.id.version,ink)
    v.setTextColor(R.id.update,ink)
    val available=availableVersion()
    v.setTextViewText(R.id.update,if(available==null)"↻" else "⬇")
    v.setContentDescription(R.id.update,if(available==null)"Check for updates" else "Version $available available. View release details.")
    v.setOnClickPendingIntent(R.id.update,PendingIntent.getActivity(this,20,Intent(this,CheckUpdates::class.java),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
    v.setContentDescription(R.id.about,"About Curbside "+appVersion)
    v.setOnClickPendingIntent(R.id.about,PendingIntent.getActivity(this,19,
        Intent(this,Main::class.java).setAction("com.kennowtech.curbside.ABOUT"),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
    v.setOnClickPendingIntent(R.id.card,openApp())
    manager.updateAppWidget(ids,v)
}
class Wake:BroadcastReceiver(){
    override fun onReceive(c:Context,intent:Intent){c.refresh(true);c.autoSync()}
}
private val lock=Any()
fun Context.refresh(deliver:Boolean)=synchronized(lock){
    val now=ZonedDateTime.now(central)
    val today=now.toLocalDate()
    val summary=Summary(this,now)
    drawWidgets(summary)
    val alarms=getSystemService(AlarmManager::class.java)!!
    fun schedule(id:Int,at:ZonedDateTime?){
        val pi=PendingIntent.getBroadcast(this,id,Intent(this,Wake::class.java).setAction(packageName+".wake."+id),PendingIntent.FLAG_IMMUTABLE)
        if(at==null){alarms.cancel(pi);return}
        val time=at.toInstant().toEpochMilli()
        if(id!=3&&alarms.canScheduleExactAlarms()){
            try{alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,time,pi);return}catch(_:SecurityException){}
        }
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,time,pi)
    }
    schedule(3,today.plusDays(1).atStartOfDay(central))
    for(kind in listOf("cart","bulk")){
        val cart=kind=="cart"
        val id=if(cart)1 else 2
        if(!prefs.getBoolean(kind,false)){schedule(id,null);continue}
        val minute=prefs.getInt(kind+"Time",1080)
        var upcoming:ZonedDateTime?=null
        for(row in if(cart)summary.route else summary.bulk){
            val target=if(cart)row.date else row.deadline.toLocalDate()
            when(reminderState(target,minute,now,prefs.getString(kind+"Last",null))){
                ReminderState.SKIP->continue
                ReminderState.FUTURE->{upcoming=trigger(target,minute);break}
                ReminderState.DUE->Unit
            }
            if(!deliver){upcoming=now.plusSeconds(2);break}
            val text=if(cart)row.carts+" · "+row.label else "Buy one sticker per item at Village Hall for "+row.label+"."
            if(sendNotice(kind,text))prefs.edit().putString(kind+"Last",target.toString()).commit()
        }
        schedule(id,upcoming)
    }
}
