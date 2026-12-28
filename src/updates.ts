import {verify,createHash} from 'node:crypto'
import {createReadStream} from 'node:fs'
import {base,type Calendar} from './schedule'
// Release builds inject the public verification key. Development builds remain offline.
export const key=process.env.CURBSIDE_PUBLIC_KEY || ''
export const host='https://kennowtech.com/curbside/'
export type Feed={revision:number, calendars:Calendar[],version:string,files:Record<string,string>}
export function readSigned(raw:string,publicKey:string,min:number):Feed{
 const {payload,signature}=JSON.parse(raw)
 if(!verify(null,Buffer.from(payload),publicKey,Buffer.from(signature,'base64')))throw Error('Untrusted update')
 const data:Feed=JSON.parse(payload)
 if(!Number.isSafeInteger(data.revision)||data.revision<Math.max(1,min)||!/^\d+\.\d+\.\d+$/.test(data.version))throw Error('Invalid revision')
 if(!Array.isArray(data.calendars)||!data.calendars.some(c=>c.year===base[0].year))throw Error('Missing baseline')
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
export async function program(feed:Feed){
 if(process.platform==='darwin'||process.platform==='linux'&&!process.env.APPIMAGE)return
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
 const files=await u.downloadUpdate()
 if(files.length!==1)throw Error('Unexpected files')
 await checkBinary(files[0],expected)
 return ()=>u.quitAndInstall()
}
