import {verify,createHash} from 'node:crypto'
import {createReadStream,createWriteStream} from 'node:fs'
import {chmod,mkdtemp,realpath,rename,rm} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {pipeline} from 'node:stream/promises'
import {base,type Calendar} from './schedule'
// Release builds inject the public verification key. Development builds remain offline.
export const key=process.env.CURBSIDE_PUBLIC_KEY || ''
export const host='https://apps.kennowtech.com/curbside/'
export type Feed={revision:number, calendars:Calendar[],version:string,androidVersion?:string,files:Record<string,string>}
export function readSigned(raw:string,publicKey:string,min:number):Feed{
 const {payload,signature}=JSON.parse(raw)
 if(!verify(null,Buffer.from(payload),publicKey,Buffer.from(signature,'base64')))throw Error('Untrusted update')
 const data:Feed=JSON.parse(payload)
 if(!Number.isSafeInteger(data.revision)||data.revision<Math.max(1,min)||!/^\d+\.\d+\.\d+$/.test(data.version))throw Error('Invalid revision')
 if(!Array.isArray(data.calendars)||!base.every(year=>data.calendars.some(c=>c.year===year.year)))throw Error('Missing baseline')
 const seen=new Set<number>()
 for(const c of data.calendars){
  if(seen.has(c.year)||!Number.isInteger(c.year)||!c.source.startsWith('https://www.greenvillewi.gov/')||!/^([a-f0-9]{64})$/.test(c.hash))throw Error('Invalid calendar')
  seen.add(c.year)
  for(const list of [c.recycling,c.shifted,c.uncertain]){
   if(!Array.isArray(list)||list.some(d=>!/^\d{4}-\d\d-\d\d$/.test(d)||new Date(d).toISOString().slice(0,10)!==d))throw Error('Invalid date')
  }
  if(c.recycling.length<25||c.recycling.length>27||c.recycling.some(d=>new Date(d).getUTCDay()!==3))throw Error('Invalid cycle')
 }
 return data
}
export async function checkBinary(path:string,expected:string){
 const digest=createHash('sha512')
 for await(const chunk of createReadStream(path))digest.update(chunk)
 if(!expected||expected!==digest.digest('base64'))throw Error('Unexpected installer')
}
export function newer(candidate:string,current:string){
 const parse=(s:string)=>{
  if(!/^(0|[1-9]\d{0,7})(\.(0|[1-9]\d{0,7})){2}$/.test(s))throw Error('Bad version')
  return s.split('.').map(Number)
 }
 const a=parse(candidate),b=parse(current)
 return (a[0]-b[0]||a[1]-b[1]||a[2]-b[2])>0
}

export async function download(name:string,path:string,expected:string,limit:number){
 if(!/^[\w.-]+$/.test(name)||!expected)throw Error('Missing release')
 const r=await fetch(host+'releases/'+name,{redirect:'error',signal:AbortSignal.timeout(180000)})
 if(!r.ok||!r.body)throw Error('Download failed')
 await pipeline(r.body,async function*(chunks){
  for await(const chunk of chunks){
   limit-=chunk.length
   if(limit<0)throw Error('Oversize download')
   yield chunk
  }
 },createWriteStream(path,{flags:'wx',mode:0o600}))
 await checkBinary(path,expected)
}

// Replace in the original directory so a failed download cannot remove the launcher.
export async function appImage(feed:Feed,path:string,enabled:()=>boolean){
 const dest=await realpath(path)
 const dir=await mkdtemp(join(dirname(dest),'.curbside-'))
 try{
  const next=join(dir,'update.AppImage')
  await download('Curbside-'+feed.version+'.AppImage',next,feed.files['linux-'+process.arch],300*1024*1024)
  await chmod(next,0o755)
  if(enabled()){await rename(next,dest);return true}
  return false
 }finally{await rm(dir,{recursive:true,force:true})}
}
export const releases='https://github.com/seeknknow/curbside/releases'
export function updatePlan(calendar:boolean,software:boolean,manual:boolean){
 return {check:manual||calendar||software,dates:manual||calendar,install:!manual&&software===true}
}
export async function program(feed:Feed,current:string,enabled:()=>boolean){
 if(!newer(feed.version,current)||!enabled())return
 if(process.platform==='linux'&&process.env.APPIMAGE){
  if(await appImage(feed,process.env.APPIMAGE,enabled))return ()=>{
   const {app}=require('electron')
   app.relaunch({execPath:process.env.APPIMAGE,args:process.execPath.startsWith('/tmp/appimage_extracted_')?['--appimage-extract-and-run']:[]})
   app.quit()
  }
  return
 }
 if(process.platform!=='win32')return
 const {autoUpdater:u}=require('electron-updater') as typeof import('electron-updater')
 u.autoDownload=false
 u.autoInstallOnAppQuit=false
 u.disableDifferentialDownload=true
 u.allowDowngrade=false
 u.logger=null
 const release=await u.checkForUpdates()
 if(!release?.isUpdateAvailable)return
 const expected=feed.files[process.platform+'-'+process.arch]
 if(!expected||release.updateInfo.version!==feed.version||release.updateInfo.files.length!==1||release.updateInfo.files[0].sha512!==expected)throw Error('Release mismatch')
 const asset=release.updateInfo.files[0]
 if(asset.url!=='Curbside Setup '+feed.version+'.exe'||'packageInfo' in asset||'packages' in release.updateInfo)throw Error('Unexpected package')
 const files=await u.downloadUpdate()
 if(files.length!==1)throw Error('Unexpected files')
 await checkBinary(files[0],expected)
 if(enabled())return ()=>u.quitAndInstall(true,true)
}
