package com.kennowtech.curbside

import android.Manifest
import android.app.*
import android.appwidget.AppWidgetManager
import android.content.*
import android.graphics.*
import android.graphics.drawable.GradientDrawable
import android.media.MediaPlayer
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.text.*
import android.view.*
import android.widget.*
import org.json.JSONObject
import java.time.*
import java.util.Locale

private fun Context.manualCheck():String{
    if(!checkFeed(true))return "Update check failed. Kept existing dates."
    refresh(false)
    return prefs.getString("installStatus","").orEmpty().ifEmpty{"Curbside "+appVersion+" is up to date. Calendar verified."}
}

class CheckUpdates:Activity(){
    override fun onCreate(state:Bundle?){
        super.onCreate(state)
        title="Curbside · "+appVersion
        val status=TextView(this).apply{setPadding(36,32,36,32);text="Checking for updates…"}
        val close=Button(this).apply{text="Close";setOnClickListener{finish()}}
        val release=Button(this).apply{
            text="View GitHub release";visibility=View.GONE
            setOnClickListener{runCatching{startActivity(releaseIntent())}}
        }
        setContentView(LinearLayout(this).apply{orientation=LinearLayout.VERTICAL;addView(status);addView(release);addView(close)})
        Thread{
            val result=applicationContext.manualCheck()
            runOnUiThread{if(!isDestroyed){status.text=result
                if(availableVersion()!=null)release.visibility=View.VISIBLE
            }}
        }.start()
    }
}

class Main:Activity(){
    lateinit var scroll:ScrollView
    var player:MediaPlayer?=null
    var checkStatus=""
    val night by lazy{dark()}
    val ink by lazy{color(if(night)"#FFF7E5" else "#192F4A")}
    val dim by lazy{color(if(night)"#BCD1E5" else "#4C6276")}
    val paper by lazy{color(if(night)"#132338" else "#FFF7E7")}
    val sheet by lazy{color(if(night)"#203650" else "#FFFFFF")}
    val accent by lazy{color(if(night)"#FFD577" else "#175C66")}
    fun color(hex:String)=Color.parseColor(hex)
    fun Int.dp()=(this*resources.displayMetrics.density).toInt()
    fun shape(fill:Int,radius:Int=24)=GradientDrawable().apply{setColor(fill);cornerRadius=radius.dp().toFloat()}
    fun message(t:String)=Toast.makeText(this,t,Toast.LENGTH_SHORT).show()
    fun link(url:String){runCatching{startActivity(Intent(Intent.ACTION_VIEW,Uri.parse(url)))}.onFailure{message("No browser available")}}
    val nm get()=getSystemService(NotificationManager::class.java)!!
    val alarms get()=getSystemService(AlarmManager::class.java)!!
    override fun onCreate(state:Bundle?){
        super.onCreate(state)
        setTheme(if(night)android.R.style.Theme_Material_NoActionBar else android.R.style.Theme_Material_Light_NoActionBar)
        scroll=ScrollView(this).apply{
            setBackgroundColor(paper)
            setOnApplyWindowInsetsListener { v,i ->
                val pad=i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
                v.setPadding(pad.left,pad.top,pad.right,pad.bottom)
                i
            }
        }
        // Some devices have no window decor until the content is attached.
        scroll.addOnAttachStateChangeListener(object : View.OnAttachStateChangeListener {
            override fun onViewAttachedToWindow(v: View) {
                val bars = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or
                    WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
                v.windowInsetsController?.setSystemBarsAppearance(if (night) 0 else bars, bars)
            }
            override fun onViewDetachedFromWindow(v: View) = Unit
        })
        setContentView(scroll)
        autoSync()
        if(state==null && intent.action=="com.kennowtech.curbside.ABOUT") about()
    }
    override fun onNewIntent(next:Intent){
        super.onNewIntent(next)
        if(next.action=="com.kennowtech.curbside.ABOUT") about()
    }
    override fun onResume(){super.onResume();render()}
    override fun onPause(){stopAudio();super.onPause()}
    private val tick=object:Runnable{
        override fun run(){render()}
    }
    override fun onStop(){scroll.removeCallbacks(tick);super.onStop()}
    fun stopAudio(){player?.release();player=null}
    fun play(){
        stopAudio()
        val uri=sound()?:return message("Choose a sound first")
        val mp=MediaPlayer()
        player=mp
        mp.setOnPreparedListener{it.start();scroll.postDelayed({if(player===mp)stopAudio()},30000)}
        mp.setOnCompletionListener{stopAudio()}
        mp.setOnErrorListener{_,_,_->stopAudio();message("Cannot play this file");true}
        runCatching{mp.setDataSource(this,uri);mp.prepareAsync()}.onFailure{stopAudio();message("Choose a readable audio file")}
    }
    fun LinearLayout.block(fill:Int=sheet,body:LinearLayout.()->Unit){
        val box=LinearLayout(this@Main).apply{
            orientation=LinearLayout.VERTICAL
            background=shape(fill,22)
            setPadding(17.dp(),14.dp(),17.dp(),14.dp())
        }
        addView(box,LinearLayout.LayoutParams(-1,-2).apply{bottomMargin=12.dp()})
        box.body()
    }
    fun LinearLayout.label(value:String,size:Int=14,tint:Int=dim,bold:Boolean=false){
        addView(TextView(this@Main).apply{
            text=value;textSize=size.toFloat();setTextColor(tint)
            if(bold)setTypeface(Typeface.DEFAULT,Typeface.BOLD)
            setPadding(0,3.dp(),0,3.dp())
        })
    }
    fun LinearLayout.row(body:LinearLayout.()->Unit){
        val box=LinearLayout(this@Main).apply{orientation=LinearLayout.HORIZONTAL;gravity=Gravity.CENTER_VERTICAL}
        addView(box,LinearLayout.LayoutParams(-1,-2))
        box.body()
    }
    fun LinearLayout.button(value:String,selected:Boolean=false,action:()->Unit){
        val item=Button(this@Main).apply{
            isAllCaps=false;text=value;textSize=14f
            setTextColor(if(selected)paper else accent)
            background=shape(if(selected)accent else paper,24)
            setPadding(6.dp(),6.dp(),6.dp(),6.dp())
            minimumHeight=48.dp()
            setOnClickListener{action()}
        }
        val horizontal=orientation==LinearLayout.HORIZONTAL
        addView(item,LinearLayout.LayoutParams(if(horizontal)0 else -1,-2,if(horizontal)1f else 0f).apply{
            topMargin=7.dp();if(horizontal&&childCount>0)marginStart=6.dp()
        })
    }
    fun LinearLayout.toggle(title:String,key:String,default:Boolean=false){
        addView(Switch(this@Main).apply{
            text=title;textSize=16f;setTextColor(ink);minHeight=48.dp()
            isChecked=prefs.getBoolean(key,default)
            setOnCheckedChangeListener{_,enabled->
                prefs.edit().putBoolean(key,enabled).apply()
                if(key=="auto"||key=="autoSoftware")autoSync()
                else if(enabled&&!nm.areNotificationsEnabled())requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS),3)
                render()
            }
        },LinearLayout.LayoutParams(-1,-2))
    }
    fun chooseDay(day:String){
        prefs.edit().putString("day",day).apply()
        render()
    }
    fun lookup(){
        val index=JSONObject(asset("streets.json"))
        val names=index.keys().asSequence().sorted().toList()
        val layout=LinearLayout(this).apply{orientation=LinearLayout.VERTICAL;setPadding(20.dp(),0,20.dp(),0)}
        val search=EditText(this).apply{hint="Street name";isSingleLine=true;importantForAutofill=View.IMPORTANT_FOR_AUTOFILL_NO;inputType=InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS}
        layout.addView(search)
        val list=ListView(this)
        layout.addView(list,LinearLayout.LayoutParams(-1,300.dp()))
        layout.label("Lookup stays on this phone. Only the weekday is saved.")
        val dialog=AlertDialog.Builder(this).setTitle("Find your zone offline").setView(layout).setNegativeButton("Cancel",null).show()
        fun filter(q:String){
            list.adapter=ArrayAdapter(this,android.R.layout.simple_list_item_1,names.filter{it.contains(q,true)})
        }
        filter("")
        search.addTextChangedListener(object:TextWatcher{
            override fun beforeTextChanged(s:CharSequence?,a:Int,b:Int,c:Int){}
            override fun onTextChanged(s:CharSequence?,a:Int,b:Int,c:Int){filter(s.toString())}
            override fun afterTextChanged(s:Editable?){}
        })
        list.setOnItemClickListener{_,_,i,_->
            val street=list.getItemAtPosition(i).toString()
            val blocks=index.getJSONObject(street)
            val keys=blocks.keys().asSequence().sorted().toList()
            val labels=keys.map{it+" · "+blocks.getString(it)}.toTypedArray()
            AlertDialog.Builder(this).setTitle(street).setItems(labels){_,j->
                val day=blocks.getString(keys[j])
                if(day in weekdays){chooseDay(day);dialog.dismiss()}
                else message("Confirm with Public Works at 920-757-7276")
            }.show()
        }
    }
    fun time(kind:String){
        val key=kind+"Time"
        val n=prefs.getInt(key,1080)
        TimePickerDialog(this,{_,h,m->prefs.edit().putInt(key,h*60+m).apply();render()},n/60,n%60,false).show()
    }
    fun tone(){
        AlertDialog.Builder(this).setTitle("Reminder sound").setSingleChoiceItems(toneNames.toTypedArray(),prefs.getInt("tone",0)){dialog,i->
            dialog.dismiss(); stopAudio()
            if(i==4){
                val pick=Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("audio/*")
                pick.putExtra(Intent.EXTRA_LOCAL_ONLY,true)
                startActivityForResult(pick,4)
            }else{prefs.edit().putInt("tone",i).apply();render()}
        }.show()
    }
    @Deprecated("Framework activity result")
    override fun onActivityResult(request:Int,result:Int,data:Intent?){
        super.onActivityResult(request,result,data)
        if(request!=4||result!=RESULT_OK)return
        val uri=data?.data?:return
        if(uri.scheme!="content")return
        runCatching{
            contentResolver.takePersistableUriPermission(uri,Intent.FLAG_GRANT_READ_URI_PERMISSION)
            val old=prefs.getString("custom",null)
            prefs.edit().putInt("tone",4).putString("custom",uri.toString()).apply()
            if(old!=null&&old!=uri.toString())runCatching{contentResolver.releasePersistableUriPermission(Uri.parse(old),Intent.FLAG_GRANT_READ_URI_PERMISSION)}
        }.onFailure{message("Choose a file available on this phone")}
    }
    private fun about(){
        AlertDialog.Builder(this)
            .setTitle("About Curbside · "+appVersion)
            .setMessage("Made by KennowTech in Greenville, Wisconsin, with help from open-source contributors.\n\nFree of charge and obligation · MIT license. Independent of the Village of Greenville.")
            .setNeutralButton("Website"){_,_->link(site)}
            .setNegativeButton("GitHub"){_,_->link("https://github.com/seeknknow/curbside")}
            .setPositiveButton("Close",null).show()
    }
    fun pin(){
        val wm=AppWidgetManager.getInstance(this)
        if(!wm.isRequestPinAppWidgetSupported||!wm.requestPinAppWidget(ComponentName(this,PickupWidget::class.java),null,null))
            message("Long-press your home screen and choose Widgets → Curbside")
    }
    fun render(){
        val y=scroll.scrollY
        val s=Summary(this)
        val body=LinearLayout(this).apply{orientation=LinearLayout.VERTICAL;setPadding(16.dp(),12.dp(),16.dp(),22.dp())}
        body.row{addView(TextView(this@Main).apply{text="Curbside";textSize=26f;setTextColor(ink);setTypeface(Typeface.DEFAULT,Typeface.BOLD)},LinearLayout.LayoutParams(0,-2,1f));button("About · "+appVersion){about()}}
        body.label("Greenville, Wisconsin   ·   Central time",14,dim)
        body.block(color("#164B59")){
            row{
                addView(ImageView(this@Main).apply{setImageResource(s.icon)},LinearLayout.LayoutParams(82.dp(),82.dp()).apply{marginEnd=12.dp()})
                val column=LinearLayout(this@Main).apply{orientation=LinearLayout.VERTICAL}
                addView(column)
                column.label(s.title,22,Color.WHITE,true)
                column.label(s.detail,15,color("#FFDF91"))
            }
            if(s.next!=null){
                label("Roll your carts out the night before.",14,Color.WHITE)
                s.route.getOrNull(1)?.let{label("Then "+it.label+" · "+it.carts,13,Color.WHITE)}
            }
        }
        body.block{
            label("Your usual pickup day",17,ink,true)
            row{for(day in weekdays)button(day.take(3),day==s.day){chooseDay(day)}}
            button("Help me find my day · offline"){lookup()}
        }
        body.block{
            label("Big items?  "+s.bulkLabel,17,ink,true)
            if(s.bulk.firstOrNull()?.deadline?.isAfter(s.now)==false)label("Booking has closed for this pickup.")
            label(s.book,15,accent,true)
            label("One prepaid sticker per item at Village Hall.")
            button("Village calendar and fees ↗"){link(village)}
        }
        body.button("Add to home screen",true){pin()}
        body.label("")
        body.block{
            label("A little heads-up",19,ink,true)
            toggle("Carts · day before","cart")
            button("Cart reminder   ·   "+clock(prefs.getInt("cartTime",1080))){time("cart")}
            toggle("Bulk booking · Tuesday","bulk")
            button("Booking reminder   ·   "+clock(prefs.getInt("bulkTime",1080))){time("bulk")}
            button("Sound   ·   "+toneNames[prefs.getInt("tone",0)]){tone()}
            row{button("Test sound"){play()};button("Stop"){stopAudio()}}
            label("Alerts use your phone’s notification volume and Do Not Disturb settings.")
            if(!nm.areNotificationsEnabled())button("Allow notifications"){
                requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS),3)
            }
            if(!alarms.canScheduleExactAlarms())button("Allow on-time alarms"){
                startActivity(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+packageName)))
            }
        }
        body.block{
            label("Appearance",17,ink,true)
            row{listOf("System","Light","Dark").forEachIndexed{i,name->
                button(name,prefs.getInt("mode",0)==i){prefs.edit().putInt("mode",i).apply();recreate()}
            }}
        }
        body.block{
            label("Calendar and updates",17,ink,true)
            toggle("Update calendar automatically","auto",true)
            toggle("Install app updates automatically","autoSoftware")
            label("Checks show new releases. Turn both switches off for manual checks only.")
            availableVersion()?.let { version ->
                button("View $version on GitHub"){runCatching{startActivity(releaseIntent())}.onFailure{message(releases)}}
            }
            label("Dates through "+s.coverage+" · "+if(prefs.contains("revision"))"Signed revision "+prefs.getInt("revision",0) else "Bundled calendar")
            if(checkStatus.isNotEmpty())label(checkStatus)
            button("Check for updates"){
                if(checkStatus=="Checking…")return@button
                checkStatus="Checking…";render()
                Thread{
                    val result=applicationContext.manualCheck()
                    runOnUiThread{if(!isDestroyed){checkStatus=result;render()}}
                }.start()
            }
            if(policy().install){
                if(!packageManager.canRequestPackageInstalls()){
                    button("Allow installs in Android settings"){
                        runCatching{startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+packageName)))}
                            .onFailure{message("Install permission unavailable")}
                    }
                }
                prefs.getString("installStatus","")?.takeIf{it.isNotEmpty()}?.let{label(it)}
                label("Android may ask for confirmation. Updates use the same signing identity.")
            }
            label("Checks contact KennowTech without sending your address, route or audio. No tracking or account.")
            label("Curbside "+appVersion+" · MIT · Free from KennowTech. Independent of the Village.")
            addView(TextView(this@Main).apply{
                text="Support Curbside (optional) ↗"
                textSize=13f
                setTextColor(dim)
                gravity=Gravity.CENTER_VERTICAL
                minHeight=48.dp()
                setOnClickListener{link(site+"donate/")}
            })
        }
        scroll.removeAllViews()
        scroll.addView(body)
        scroll.post{scroll.scrollTo(0,y)}
        refresh(false)
        scroll.removeCallbacks(tick)
        scroll.postDelayed(tick,60020L-System.currentTimeMillis()%60000)
    }
}
