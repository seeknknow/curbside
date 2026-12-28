import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'
import {base,local,schedule,describe,routes,label,add} from './schedule'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,existsSync} from 'node:fs'
import {readSigned,key,host,download,updatePlan,newer,type Feed} from './updates'

export function report(now=local(),years=base){
 const days=Object.fromEntries(routes.map(day=>[day,schedule(day,now,years).map(row=>({
  ...row,when:describe(row,now.date),bookBy:label(row.deadline),pickup:label(row.date)
 }))]))
 return {days,today:now.date,tomorrow:add(now.date,1),minute:now.hour*60+now.minute,stamp:Math.floor(Date.now()/60000),
  coverage:Math.max(...years.map(y=>y.year)),source:years.find(y=>y.year===Number(now.date.slice(0,4)))?.source}
}

export function widgetVersion(path:string){
 const plugin=JSON.parse(readFileSync(join(path,'metadata.json'),'utf8')).KPlugin
 if(plugin.Id!=='com.kennowtech.curbside')throw Error('Unexpected widget')
 return plugin.Version as string
}
export async function upgradeWidget(feed:Feed,root:string){
 const id='com.kennowtech.curbside'
 const active=join(root,id)
 if(!newer(feed.version,widgetVersion(active)))return false
 const stage=mkdtempSync(join(root,'.curbside-'))
 const archive=join(stage,'update.plasmoid'),next=join(stage,id),backup=join(stage,'previous')
 try{
  await download(id+'-'+feed.version+'.plasmoid',archive,feed.files.plasma,16*1024*1024)
  execFileSync('kpackagetool6',['-t','Plasma/Applet','-p',stage,'-i',archive],{timeout:30000})
  if(widgetVersion(next)!==feed.version||!existsSync(join(next,'contents/ui/report.cjs')))throw Error('Incomplete update')
  if(!newer(feed.version,widgetVersion(active)))return false
  renameSync(active,backup)
  try{renameSync(next,active)}catch(error){renameSync(backup,active);throw error}
  return true
 }finally{
  if(existsSync(active))rmSync(stage,{recursive:true,force:true})
 }
}
async function run(){
 const root=join(homedir(),'.local/share/plasma/plasmoids')
 let softwareFailed=false,installed='',available='',lastMode=''
 try{installed=widgetVersion(join(root,'com.kennowtech.curbside'))}catch{}
 const dir=join(process.env.XDG_DATA_HOME||join(homedir(),'.local/share'),'curbside')
 const path=join(dir,'calendar.json')
 let calendars=base, revision=0, checked=0, failed=false, previous=''
 try{
  const cache=JSON.parse(readFileSync(path,'utf8'))
  if(cache.raw){
   const feed=readSigned(cache.raw,key,1)
   calendars=feed.calendars
   revision=feed.revision
   previous=cache.raw
  }
  lastMode=cache.mode
  if(installed&&cache.available&&newer(cache.available,installed))available=cache.available
  checked=Number(cache.checked)
  failed=!!cache.failed
  softwareFailed=!!cache.softwareFailed
 }catch{}
 const manual=process.argv.includes('--check-now')
 const auto=process.argv.includes('--install-software')
 const plan=updatePlan(!process.argv.includes('--skip-calendar'),auto,manual)
 const mode=JSON.stringify(plan)
 if(manual||(plan.check&&process.argv.includes('--sync')&&(mode!==lastMode||!checked||Date.now()-checked>=86400000||checked>Date.now()))){
  mkdirSync(dir,{recursive:true,mode:0o700})
  let raw=''
  try{
   const response=await fetch(host+'feed.json',{redirect:'error',signal:AbortSignal.timeout(8000)})
   if(!response.ok)throw Error()
   const incoming=await response.text()
   const verified=readSigned(incoming,key,revision)
   if(!installed)throw Error('Missing installation')
   const next=newer(verified.version,installed)?verified.version:''
   raw=incoming
   available=next
   softwareFailed=false
   if(next&&plan.install){
    try{await upgradeWidget(verified,root);available=''}catch{softwareFailed=true}
   }
  }catch{}
  const tmp=path+'.'+process.pid
  writeFileSync(tmp,JSON.stringify({softwareFailed,mode,available,raw:plan.dates&&raw?raw:previous,checked:Date.now(),failed:!raw}),{mode:0o600})
  renameSync(tmp,path)
  if(manual)console.log(JSON.stringify({failed:!raw,softwareFailed,...(available?{available}:{}),installed:widgetVersion(join(root,'com.kennowtech.curbside'))}))
 }
 if(!manual&&!process.argv.includes('--sync'))console.log(JSON.stringify({...report(local(),calendars),revision,failed,softwareFailed,installed,available}))
}
if(process.argv[1]?.endsWith('/report.cjs'))void run()
