import {app, BrowserWindow, ipcMain, Menu, Tray, nativeImage, shell, Notification, dialog, type MenuItemConstructorOptions as Item} from 'electron'
import {nativeTheme,screen} from 'electron'
import {clockTime,due,tones} from './alarm'
import {basename,isAbsolute} from 'node:path'
import {statSync} from 'node:fs'
import {watchFile} from 'node:fs'
import {homedir} from 'node:os'
import {execFileSync} from 'node:child_process'
const kde=process.platform==='linux'&&process.env.XDG_CURRENT_DESKTOP?.split(':').includes('KDE')
// KWin positions native Wayland toplevels itself. XWayland allows tray anchoring.
if(kde&&process.env.DISPLAY){
 if(process.env.GTK_IM_MODULE==='wayland')process.env.GTK_IM_MODULE='xim'
 app.commandLine.appendSwitch('ozone-platform','x11')
 app.disableHardwareAcceleration()
}
const paletteFile=join(process.env.XDG_CONFIG_HOME||join(homedir(),'.config'),'kdeglobals')
import {systemColors,updateLabel} from './appearance'
function colors(){
 if(!kde)return {}
 try{
  return systemColors(readFileSync(paletteFile,'utf8'))
 }catch{return {}}
}
import {join} from 'node:path'
import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {base,local,schedule,describe,label,routes,add,type Route} from './schedule'
import {host,key,readSigned,program,newer,releases,updatePlan} from './updates'
import streets from './streets.json'
const village='https://www.greenvillewi.gov/department/garbage_and_recycling.php'
const file=(name:string)=>join(app.getPath('userData'),name)
function save(name:string,data:string){
 writeFileSync(file(name+'.tmp'),data,{mode:0o600})
 renameSync(file(name+'.tmp'),file(name))
}
const themes=['system','light','dark'] as const
type Theme=typeof themes[number]
const themeNames={system:'Follow system',light:'Light',dark:'Dark'}
let prefs:{autoSoftware?:boolean,notified?:string,cartMinute?:number,bulkMinute?:number,tone?:keyof typeof tones,audioFile?:string,theme?:Theme,day?:Route,remind?:boolean,bulk?:boolean,offline?:boolean,last?:string,lastBulk?:string}={}
try{prefs=JSON.parse(readFileSync(file('preferences.json'),'utf8'))||{}}catch{}
if(typeof prefs.offline!=='boolean')prefs.offline=false
if(!routes.includes(prefs.day!))delete prefs.day
if(!themes.includes(prefs.theme!))prefs.theme='system'
const validMinute=(n:number)=>Number.isInteger(n)&&n>=0&&n<1440
if(!validMinute(prefs.cartMinute!))prefs.cartMinute=1080
if(!validMinute(prefs.bulkMinute!))prefs.bulkMinute=1080
if(!Object.hasOwn(tones,prefs.tone!))prefs.tone='silent'
function changeTheme(theme:Theme){
 nativeTheme.themeSource=theme
 set({theme})
}
function set(change:Partial<typeof prefs>){
 Object.assign(prefs,change)
 save('preferences.json',JSON.stringify(prefs))
 refresh()
}
let calendars=base,revision=0
let status='',available=''
const policy=(manual=false)=>updatePlan(!prefs.offline,prefs.autoSoftware===true,manual)
function toggleUpdate(software:boolean){
 status=''
 if(software){install=undefined;set({autoSoftware:!policy().install})}
 else set({offline:!prefs.offline})
 void check()
}
const checkLabel=()=>updateLabel(!!key,!policy().check,busy,status)
let install:(()=>void)|undefined,busy=false
function accept(raw:string){
 const verified=readSigned(raw,key,revision)
 revision=verified.revision
 calendars=verified.calendars
 return verified
}
async function check(manual=false){
 if(!key||!policy(manual).check||busy)return
 if(install)return
 busy=true
 sendPanel()
 try{
  const response=await fetch(host+'feed.json',{redirect:'error',signal:AbortSignal.timeout(15000)})
  if(!response.ok)throw Error()
  const raw=await response.text()
  const plan=policy(manual)
  if(!plan.check)return
  const feed=plan.dates?accept(raw):readSigned(raw,key,revision)
  const hasUpdate=newer(feed.version,app.getVersion())
  if(plan.dates)save('feed.json',raw)
  available=hasUpdate?feed.version:''
  status=hasUpdate?'Curbside '+available+' available':plan.dates?'Up to date · calendar revision '+revision:'Software up to date'
  if(hasUpdate&&!plan.install&&prefs.notified!==available){
   if(!manual&&Notification.isSupported()){
    const note=new Notification({title:status,body:'View the official release on GitHub.'})
    note.on('click',()=>void shell.openExternal(releases))
    note.show()
   }
   set({notified:available})
  }
  if(hasUpdate&&plan.install&&app.isPackaged&&!install){
   try{install=await program(feed,app.getVersion(),()=>policy().install)}
   catch{status='App update failed · see GitHub releases'}
   if(install){
    status='Verified '+feed.version+' · restarting when idle'
    const timer=setInterval(()=>{
     if(!policy().install||!install){clearInterval(timer);return}
     if(!panel?.isVisible()&&install){clearInterval(timer);install()}
    },60000)
   }
  }
 }catch{status='Check failed · using saved calendar'}
 finally{busy=false;refresh();sendPanel()}
}
const info=(label:string):Item=>({label,enabled:false})
const repository='https://github.com/seeknknow/curbside'
const link=(label:string,url:string):Item=>({label,click:()=>{void shell.openExternal(url)}})
const sep:Item={type:'separator'}
function choose(day:Route){set({day,last:undefined})}
function finder():Item[]{
 const groups:Record<string,Item[]>={}
 for(const [name,blocks] of Object.entries(streets)){
  const first=name.charAt(0)
  const rows=Object.entries(blocks).map(([block,day]):Item=>routes.includes(day as Route)?
   {label:block+' · '+day,click:()=>choose(day as Route)}:info(block+' · call Public Works'))
  const entry:Item=rows.length===1?{...rows[0],label:name+' · '+rows[0].label!.split(' · ')[1]}:{label:name,submenu:rows}
  ;(groups[first]??=[]).push(entry)
 }
 return [info('Choose your street, then your block if listed'),info('Only the weekday is saved on this device.'),info('Unsure or missing? Call 920-757-7276.'),sep,...Object.entries(groups).map(([label,submenu])=>({label,submenu}))]
}
let tray:Tray,signature=''
const streetMenu=finder()
let player:BrowserWindow|undefined
let warning=''
function stopSound(){
 const current=player
 player=undefined
 current?.destroy()
 sendPanel()
}
function playSound(fallback=false){
 stopSound()
 const tone=fallback?'chime':prefs.tone
 if(!tone||tone==='silent')return
 if(!fallback)warning=''
 const path=tone==='custom'?prefs.audioFile:join(app.getAppPath(),'out',tone+'.wav')
 try{
  if(!path||!isAbsolute(path)||!/[.](mp3|wav|ogg|flac|m4a)$/i.test(path)||/^[\\/]{2}/.test(path))throw Error()
  const file=statSync(path)
  if(!file.isFile()||file.size>25*1024*1024)throw Error()
  const bytes=readFileSync(path)
  const win=new BrowserWindow({show:false,skipTaskbar:true,webPreferences:{
   preload:join(app.getAppPath(),'out','audio.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,autoplayPolicy:'no-user-gesture-required'
  }})
  player=win
  win.webContents.once('did-finish-load',()=>{if(player===win)win.webContents.send('play',bytes)})
  win.webContents.ipc.once('ended',()=>{if(player===win)stopSound()})
  win.webContents.ipc.once('bad-audio',()=>{if(player===win){warning='Unable to decode audio';stopSound();if(!fallback)playSound(true)}})
  setTimeout(()=>{if(player===win)stopSound()},35000)
  void win.loadURL('about:blank')
  sendPanel()
 }catch{
  warning='Audio unavailable. Choose a local file up to 25 MB.'
  if(!fallback)playSound(true)
  sendPanel()
 }
}
async function pickAudio(){
 const result=await dialog.showOpenDialog({title:'Choose a reminder sound',properties:['openFile'],filters:[{name:'Audio',extensions:['wav','mp3','ogg','flac','m4a']}]})
 if(!result.canceled&&result.filePaths[0]){
  warning=''
  set({audioFile:result.filePaths[0],tone:'custom'})
 }
 showPanel()
}
function notify(title:string,body:string){
 if(Notification.isSupported())new Notification({title,body,silent:true,icon:join(app.getAppPath(),'out','icon.png')}).show()
}
function refresh(){
 if(!tray)return
 const now=local(),day=prefs.day
 const next=day?schedule(day,now,calendars):[],pickup=next[0]
 const bulk=schedule('Thursday',now,calendars)
 const open=bulk.find(b=>!b.closed)
 const summary=!day?'Pick your usual day':pickup?pickup.carts+' · '+describe(pickup,now.date):'No verified pickup · check Village calendar'
 const icon=!day?'choose':!pickup||pickup.recycling===null?'unknown':pickup.recycling?'both':'trash'
 const image=nativeImage.createFromPath(join(app.getAppPath(),'out',icon+'.png')).resize({width:process.platform==='darwin'?20:32})
 const items:Item[]=[{label:'Open Curbside',click:showPanel},info(summary)]
 if(pickup){
  items.push(info('Carts out by 5 AM · put out the night before'))
  if(pickup.recycling===null)items.push(info('Recycling unclear · call 920-757-7276'))
  items.push({label:'Coming up',submenu:[...next.map(n=>info(label(n.date)+' · '+n.carts+(n.moved?' · shifted':''))),...(next.length<4?[info('Waiting for the next calendar')]:[])]})
 }
 items.push(sep,info('Bulk pickup  ·  '+(bulk.length?describe(bulk[0],now.date):'Awaiting calendar')))
 if(bulk[0]?.closed)items.push(info('Booking closed for '+label(bulk[0].date)))
 if(open)items.push(info('Book '+label(open.date)+' by noon '+label(open.deadline)))
 items.push(info('One prepaid sticker per item · Village Hall'),link('Pickup rules and fees ↗',village),sep,
 {label:'Collection day · '+(day??'Select'),submenu:routes.map(d=>({label:d,type:day?'radio':'normal',checked:d===day,click:()=>choose(d)}))},
 {label:'Find my zone offline',submenu:streetMenu},
 {label:'Appearance',submenu:themes.map(theme=>({label:themeNames[theme],type:'radio',checked:theme===prefs.theme,click:()=>changeTheme(theme)}))},
 {label:'Reminders · Central time',submenu:[
 {label:'Carts · day before at '+clockTime(prefs.cartMinute!),type:'checkbox',checked:!!prefs.remind,click:()=>set({remind:!prefs.remind})},
 {label:'Bulk booking · Tuesday at '+clockTime(prefs.bulkMinute!),type:'checkbox',checked:!!prefs.bulk,click:()=>set({bulk:!prefs.bulk})},
 {label:'Edit times and sound',click:showPanel}]},
 {label:'Calendar and updates',submenu:[info(checkLabel()),...calendars.map(c=>link(c.year+' · Village calendar ↗',c.source)),
 {label:'Update calendar automatically',type:'checkbox',enabled:!!key,checked:!prefs.offline,click:()=>toggleUpdate(false)},
 {label:'Install software automatically',type:'checkbox',enabled:!!key,checked:policy().install,click:()=>toggleUpdate(true)},
 link(available?'View '+available+' on GitHub ↗':'GitHub releases ↗',releases),
 {label:'Check now',enabled:!!key&&!busy,click:()=>{void check(true)}}]},
 {label:'About Curbside',submenu:[{label:'About and privacy',click:()=>{void dialog.showMessageBox({title:'Curbside',message:'Curbside '+app.getVersion()+' · KennowTech',detail:'Free and open source under MIT. Independent of the Village. No advertising, telemetry or account. Your route, preferences, reminder dates and verified schedules stay on this device. Street lookup works offline. Checks contact KennowTech without a street or route. The server can see your IP address. External links open in your browser.\n\nGreenville Public Works · 920-757-7276'})}},link('Curbside website ↗',host),link('GitHub ↗',repository),link('Support Curbside (optional) ↗',host+'donate/')]} )
 if(install)items.push({label:'Restart to install verified update',click:()=>{if(policy().install)install?.()}})
 items.push(sep,{label:'Quit Curbside',click:()=>app.quit()})
 const id=JSON.stringify(items)
 if(id!==signature){
  signature=id
  sendPanel()
  tray.setImage(image)
  tray.setToolTip(summary)
  tray.setContextMenu(Menu.buildFromTemplate(items))
 }
 const tomorrow=add(now.date,1),minute=now.hour*60+now.minute
 let ring=false
 if(pickup&&due(!!prefs.remind,minute,prefs.cartMinute!,tomorrow,pickup.date,prefs.last)){
  notify('Curbside · tomorrow by 5 AM',pickup.carts)
  prefs.last=tomorrow
  ring=true
 }
 if(open&&due(!!prefs.bulk,minute,prefs.bulkMinute!,tomorrow,open.deadline,prefs.lastBulk)){
  notify('Bulk pickup · '+label(open.date),'Buy one sticker per item by noon tomorrow at Village Hall.')
  prefs.lastBulk=tomorrow
  ring=true
 }
 if(ring){
  save('preferences.json',JSON.stringify(prefs))
  playSound()
 }
}
let panel:BrowserWindow|undefined
function sendPanel(){
 if(!panel||panel.isDestroyed())return
 const now=local()
 const pickup=prefs.day?schedule(prefs.day,now,calendars)[0]:undefined
 const bulk=schedule('Thursday',now,calendars)
 const open=bulk.find(row=>!row.closed)
 panel.webContents.send('state',{
  version:app.getVersion(),busy,available,calendar:!prefs.offline,software:policy().install,status:checkLabel(),ready:!!install,canCheck:!!key,day:prefs.day,streets,routes,theme:prefs.theme,themeNames,palette:prefs.theme==='system'?colors():{},
  scene:!prefs.day?'choose':!pickup||pickup.recycling===null?'unknown':pickup.recycling?'both':'trash',
  title:pickup?.carts??(prefs.day?'Waiting for new dates':'Pick your usual day'),
  when:pickup?describe(pickup,now.date)+' · by 5 AM':prefs.day?'No verified pickup yet. Check the Village calendar.':'Select your regular weekday or find it below.',
  bulk:bulk[0]?describe(bulk[0],now.date):'Awaiting calendar',
  booking:open?'Book '+label(open.date)+' by noon '+label(open.deadline):'No open booking dates listed',
  remind:!!prefs.remind,bulkReminder:!!prefs.bulk,cartMinute:prefs.cartMinute,bulkMinute:prefs.bulkMinute,
  tones,tone:prefs.tone,playing:!!player,warning,audioName:prefs.audioFile?basename(prefs.audioFile):''
 })
}
function anchor(win:BrowserWindow){
 const point=screen.getCursorScreenPoint()
 const display=screen.getDisplayNearestPoint(point)
 let {x,y,width,height}=display.workArea
 // XWayland can return the screen bounds for the work area and (0,0) for the pointer.
 if(kde&&process.env.DISPLAY&&screen.getAllDisplays().length===1){
  try{
   const area=execFileSync('xprop',['-root','_NET_WORKAREA'],{encoding:'utf8',timeout:300})
   const values=area.split('=')[1].split(',').slice(0,4).map(n=>Math.round(Number(n)/display.scaleFactor))
   if(values.length===4&&values.every(Number.isFinite)&&values[2]>390&&values[3]>300)
    [x,y,width,height]=values
  }catch{}
  if(!point.x&&!point.y){
   point.x=x+width
   point.y=y>0?y:y+height
  }
 }
 const [w,h]=win.getSize()
 const left=Math.max(x+6,Math.min(point.x-Math.round(w/2),x+width-w-6))
 const top=point.y<y+height/2?y+6:y+height-h-6
 win.setPosition(left,top)
}
function showPanel(){
 if(!tray){pending=true;return}
 if(panel){
  if(panel.isMinimized())panel.restore()
  anchor(panel)
  panel.show()
  panel.focus()
  sendPanel()
  return
 }
 const win=new BrowserWindow({title:'Curbside',width:396,height:Math.min(466,screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea.height-12),
  type:kde?'toolbar':undefined,frame:false,transparent:true,skipTaskbar:true,alwaysOnTop:true,resizable:false,fullscreenable:false,
  show:false,backgroundColor:'#00000000',icon:join(app.getAppPath(),'out','icon.png'),
  webPreferences:{preload:join(app.getAppPath(),'out','panel.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false}})
 panel=win
 win.setMenu(null)
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',event=>event.preventDefault())
 win.once('closed',()=>{panel=undefined})
 win.on('show',()=>setTimeout(()=>{
  if(!win.isDestroyed()&&win.isVisible())win.setSkipTaskbar(true)
 },120))
 // A hide can synchronously emit blur on X11. Wait until the native transition completes.
 win.on('blur',()=>setImmediate(()=>{
  if(!win.isDestroyed()&&win.isVisible()&&!win.isFocused())win.hide()
 }))
 win.webContents.on('before-input-event',(_,input)=>{if(input.key==='Escape')win.hide()})
 win.webContents.once('did-finish-load',()=>{if(!win.isDestroyed()){sendPanel();anchor(win);win.show();win.focus()}})
 void win.loadURL('about:blank')
}
let pending=process.argv.includes('--open')
app.on('window-all-closed',()=>{})
app.on('second-instance',showPanel)
app.on('activate',showPanel)
ipcMain.on('action',(event,value)=>{
 if(event.sender!==panel?.webContents)return
 if(value==='check-now')void check(true)
 else if(value==='restart'&&policy().install)install?.()
 else if(value==='releases')void shell.openExternal(releases)
 else if(value==='toggle-calendar'||value==='toggle-software')toggleUpdate(value==='toggle-software')
 else if(routes.includes(value))choose(value)
 else if(themes.includes(value))changeTheme(value)
 else if(value==='carts')set({remind:!prefs.remind})
 else if(value==='bulk')set({bulk:!prefs.bulk})
 else if(value==='preview')player?stopSound():playSound()
 else if(value==='choose-audio'){stopSound();void pickAudio()}
 else if(value&&typeof value==='object'){
  if(validMinute(value.cartMinute))set({cartMinute:value.cartMinute})
  if(validMinute(value.bulkMinute))set({bulkMinute:value.bulkMinute})
  if(typeof value.tone==='string'&&Object.hasOwn(tones,value.tone)){
   stopSound();warning=''
   set({tone:value.tone})
   sendPanel()
  }
 }
 else if(value==='website')void shell.openExternal(host)
 else if(value==='github')void shell.openExternal(repository)
 else if(value==='rules')void shell.openExternal(village)
 else if(value==='support')void shell.openExternal(host+'donate/')
 else if(value==='dismiss')panel?.hide()
})
if(!app.requestSingleInstanceLock())app.quit()
else app.whenReady().then(()=>{
 nativeTheme.themeSource=prefs.theme??'system'
 if(kde)watchFile(paletteFile,{interval:1500,persistent:false},()=>sendPanel())
 app.dock?.hide()
 app.setAppUserModelId('com.kennowtech.curbside')
 if(key)try{
  const saved=accept(readFileSync(file('feed.json'),'utf8'))
  if(newer(saved.version,app.getVersion()))available=saved.version
 }catch{}
 tray=new Tray(join(app.getAppPath(),'out','choose.png'))
 tray.on('click',()=>panel?.isVisible()?panel.hide():showPanel())
 refresh()
 if(pending)showPanel()
 function tick(){setTimeout(()=>{refresh();tick()},60050-Date.now()%60000)}
 tick()
 void check()
 setInterval(()=>void check(),86400000)
})
