package com.kennowtech.curbside

import android.app.job.*
import android.content.*
import android.content.res.Configuration
import android.net.Uri
import org.json.JSONObject
import java.net.*
import java.security.*
import java.security.spec.X509EncodedKeySpec
import java.time.*
import java.util.Base64
import javax.net.ssl.HttpsURLConnection

const val site="https://apps.kennowtech.com/curbside/"
const val village="https://www.greenvillewi.gov/department/garbage_and_recycling.php"
val Context.prefs get()=getSharedPreferences("curbside",Context.MODE_PRIVATE)
fun Context.asset(name:String)=assets.open(name).bufferedReader().use{it.readText()}
fun Context.dark()=when(prefs.getInt("mode",0)){
    1->false
    2->true
    else->resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK==Configuration.UI_MODE_NIGHT_YES
}
fun calendar(data:JSONObject):YearPlan {
    fun dates(key:String):Set<String>{
        val list=data.getJSONArray(key)
        return (0 until list.length()).map{LocalDate.parse(list.getString(it)).toString()}.toSet()
    }
    return YearPlan(dates("shifted"),dates("recycling"),dates("uncertain")).also{require(it.both.size in 25..27)}
}
fun Context.plans():Map<Int,YearPlan> {
    val result=listOf(2026,2027).associateWith { calendar(JSONObject(asset("$it.json"))) }.toMutableMap()
    val updates=prefs.getString("plans",null)?:return result
    runCatching{
        val array=org.json.JSONArray(updates)
        repeat(array.length()){val row=array.getJSONObject(it);result[row.getInt("year")]=calendar(row)}
    }
    return result
}
class Summary(context:Context,val now:ZonedDateTime=ZonedDateTime.now(central)){
    val day=context.prefs.getString("day","").orEmpty()
    private val years=context.plans()
    val route=pickups(years,day,now)
    val bulk=pickups(years,"Thursday",now)
    val next=route.firstOrNull()
    val booking=bulk.firstOrNull{it.deadline>now}
    val title=next?.carts?:if(day.isBlank())"Pick your day" else "Waiting for dates"
    val detail=next?.let{it.label+" · by 5 AM"}?:if(day.isBlank())"Find your zone offline" else "New dates will show here"
    val icon=when{day.isBlank()->R.drawable.choose; next?.recycling==null->R.drawable.unknown;next.recycling==true->R.drawable.both;else->R.drawable.trash}
    val bulkLabel="Bulk · "+(bulk.firstOrNull()?.label?:"Awaiting dates")
    val book=booking?.let{(if(it==bulk.firstOrNull())"Book by noon " else "For "+it.date.shortDate()+", book by noon ")+it.deadline.toLocalDate().shortDate()}?:"No open booking dates"
    val coverage=years.keys.max()
}
fun Context.policy(manual:Boolean=false)=UpdatePolicy(prefs.getBoolean("auto",true),prefs.getBoolean("autoSoftware",false),manual)
fun Context.checkFeed(manual:Boolean=false):Boolean=synchronized(Sync::class.java){runCatching{
    val conn=URL(site+"feed.json").openConnection() as HttpsURLConnection
    val raw=try{
        conn.connectTimeout=6000;conn.readTimeout=6000;conn.instanceFollowRedirects=false
        require(conn.responseCode==200)
        conn.inputStream.bufferedReader().use{reader->
            val body=StringBuilder()
            val buf=CharArray(4096)
            while(true){val n=reader.read(buf);if(n<0)break;body.append(buf,0,n);require(body.length<512000)}
            JSONObject(body.toString())
        }
    }finally{conn.disconnect()}
    val payload=raw.getString("payload")
    val publicBytes=Base64.getDecoder().decode(asset("release.pub").lines().filterNot{it.startsWith("--")}.joinToString(""))
    val publicKey=KeyFactory.getInstance("Ed25519").generatePublic(X509EncodedKeySpec(publicBytes))
    val verifier=Signature.getInstance("Ed25519")
    verifier.initVerify(publicKey);verifier.update(payload.toByteArray())
    require(verifier.verify(Base64.getDecoder().decode(raw.getString("signature"))))
    val data=JSONObject(payload)
    val rev=data.getInt("revision")
    require(rev>=prefs.getInt("revision",1))
    val calendars=data.getJSONArray("calendars")
    require(calendars.length()>0)
    repeat(calendars.length()){calendar(calendars.getJSONObject(it))}
    val version=data.optString("androidVersion","")
    require(version.isEmpty()||version.matches(Regex("[0-9]+[.][0-9]+[.][0-9]+")))
    val mode=policy(manual)
    if(!mode.check)return@synchronized false
    val edit=prefs.edit().putString("androidVersion",version)
    if(mode.dates)edit.putString("plans",calendars.toString()).putInt("revision",rev)
    check(edit.commit())
    runCatching{updateSoftware(version,data.optJSONObject("files")?.optString("android").orEmpty(),manual)}
        .onFailure{updateStatus("App update failed. Your installed version is unchanged.")}
    true
}.getOrDefault(false)}
fun Context.autoSync(){
    val jobs=getSystemService(JobScheduler::class.java)!!
    if(!policy().check){jobs.cancel(72);return}
    if(jobs.getPendingJob(72)==null)runCatching{jobs.schedule(JobInfo.Builder(72,ComponentName(this,Sync::class.java)).setPersisted(true)
        .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(86400000L).build())}
}
class Sync:JobService(){
    override fun onStartJob(p:JobParameters):Boolean{
        Thread{
            if(policy().check&&checkFeed())refresh(false)
            jobFinished(p,false)
        }.start()
        return true
    }
    override fun onStopJob(p:JobParameters)=true
}
