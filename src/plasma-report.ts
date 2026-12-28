import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'
import {base,local,schedule,describe,routes,label,add} from './schedule'
import {readSigned,key,host} from './updates'

export function report(now=local(),years=base){
 const days=Object.fromEntries(routes.map(day=>[day,schedule(day,now,years).map(row=>({
  ...row,when:describe(row,now.date),bookBy:label(row.deadline),pickup:label(row.date)
 }))]))
 return {days,today:now.date,tomorrow:add(now.date,1),minute:now.hour*60+now.minute,stamp:Math.floor(Date.now()/60000),
  coverage:Math.max(...years.map(y=>y.year)),source:years.find(y=>y.year===Number(now.date.slice(0,4)))?.source}
}

async function run(){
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
  checked=Number(cache.checked)
  failed=!!cache.failed
 }catch{}
 if(process.argv.includes('--sync')&&(!checked||Date.now()-checked>=86400000||checked>Date.now())){
  mkdirSync(dir,{recursive:true,mode:0o700})
  let raw=''
  try{
   const response=await fetch(host+'feed.json',{redirect:'error',signal:AbortSignal.timeout(8000)})
   if(!response.ok)throw Error()
   const incoming=await response.text()
   const verified=readSigned(incoming,key,revision)
   if(verified.revision>=revision)raw=incoming
  }catch{}
  const tmp=path+'.'+process.pid
  writeFileSync(tmp,JSON.stringify({raw:raw||previous,checked:Date.now(),failed:!raw}),{mode:0o600})
  renameSync(tmp,path)
 }
 if(!process.argv.includes('--sync'))console.log(JSON.stringify({...report(local(),calendars),revision,failed}))
}
if(process.argv[1]?.endsWith('/report.cjs'))void run()
