import {test,expect,mock} from 'bun:test'
import {newer,appImage,program,download,type Feed} from '../src/updates'
import {mkdtempSync,rmSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import {join} from 'node:path'

test('U4 · stable versions only, numeric ordering, disabled checks',async()=>{
 expect(newer('1.10.0','1.9.99')).toBe(true)
 expect(newer('1.0.0','1.0.0')).toBe(false)
 expect(newer('0.1.7','0.2.0')).toBe(false)
 for(const bad of ['../../a','0.1.07','1.0.0-rc1','1.0','1.2.9999999999'])
  expect(()=>newer(bad,'1.0.0')).toThrow()
 expect(await program({version:'2.0.0'} as Feed,'1.0.0',()=>false)).toBeUndefined()
})
test('U4 · interrupted, tampered and paused updates retain original launcher',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'curbside-'))
 const path=join(dir,'custom.AppImage')
 const original=globalThis.fetch
 const digest=createHash('sha512').update('verified').digest('base64')
 const feed={version:'0.1.7',files:{['linux-'+process.arch]:digest}} as Feed
 try{
  await Bun.write(path,'old')
  for(const response of [new Response('wrong'),new Response(null,{status:503})]){
   globalThis.fetch=(async()=>response) as typeof fetch
   await expect(appImage(feed,path,()=>true)).rejects.toThrow()
   expect(await Bun.file(path).text()).toBe('old')
  }
  globalThis.fetch=(async()=>new Response('verified')) as typeof fetch
  await expect(download('large',join(dir,'large'),digest,1)).rejects.toThrow()
  expect(await appImage(feed,path,()=>false)).toBe(false)
  expect(await Bun.file(path).text()).toBe('old')
  expect(await appImage(feed,path,()=>true)).toBe(true)
  expect(await Bun.file(path).text()).toBe('verified')
  expect(statSync(path).mode&0o111).toBe(0o111)
 }finally{globalThis.fetch=original;rmSync(dir,{recursive:true,force:true})}
})
test('K4 · updating never restarts the shell',async()=>{
 const helper=await Bun.file('src/plasma-report.ts').text()
 expect(helper).not.toMatch(/systemctl|plasmashell|kquitapp/)
})

test('U4 · Windows installer requires matching metadata and actual bytes before silent restart',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'curbside-'))
 const exe=join(dir,'setup.exe')
 const platform=Object.getOwnPropertyDescriptor(process,'platform')!
 const hash=createHash('sha512').update('setup').digest('base64')
 const feed={version:'1.0.0',files:{['win32-'+process.arch]:hash}} as Feed
 const asset={url:'Curbside Setup 1.0.0.exe',sha512:hash}
 const quitAndInstall=mock(()=>{})
 const downloadUpdate=mock(async()=>[exe])
 const checkForUpdates=async()=>({isUpdateAvailable:true,updateInfo:{version:feed.version,files:[asset]}})
 mock.module('electron-updater',()=>({autoUpdater:{quitAndInstall,downloadUpdate,checkForUpdates}}))
 try{
  Object.defineProperty(process,'platform',{value:'win32'})
  const check=()=>program(feed,'0.9.9',()=>true)
  asset.url='other.exe'
  await expect(check()).rejects.toThrow()
  expect(downloadUpdate).not.toHaveBeenCalled()
  asset.url='Curbside Setup 1.0.0.exe'
  downloadUpdate.mockRejectedValueOnce(new Error('interrupted'))
  await expect(check()).rejects.toThrow('interrupted')
  expect(quitAndInstall).not.toHaveBeenCalled()
  await Bun.write(exe,'wrong')
  await expect(check()).rejects.toThrow()
  expect(quitAndInstall).not.toHaveBeenCalled()
  await Bun.write(exe,'setup')
  const apply=await check()
  expect(apply).toBeFunction()
  apply!()
  expect(quitAndInstall).toHaveBeenCalledWith(true,true)
 }finally{
  Object.defineProperty(process,'platform',platform)
  mock.restore()
  rmSync(dir,{recursive:true,force:true})
 }
})
