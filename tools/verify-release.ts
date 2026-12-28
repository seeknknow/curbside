// Run after signing. Exercise the same disk writes with a local transport and isolated paths.
import {execFileSync} from 'node:child_process'
import {join,resolve} from 'node:path'
import {mkdirSync,mkdtempSync,rmSync,statSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {version} from '../package.json'
import {host,readSigned,checkBinary,appImage,newer} from '../src/updates'
import {upgradeWidget,widgetVersion} from '../src/plasma-report'

const key=await Bun.file('release.pub').text()
const last=readSigned(await Bun.file('calendar/feed.json').text(),key,1)
const feed=readSigned(await Bun.file('dist/feed.json').text(),key,last.revision+1)
assert.equal(feed.version,version)
const androidOnly=version===last.version
if(androidOnly){
 assert(feed.androidVersion && newer(feed.androidVersion,last.androidVersion??last.version))
 assert.deepEqual(feed.calendars,last.calendars)
 assert.deepEqual({...feed.files,android:last.files.android},last.files)
}else assert(newer(version,last.version)&&feed.androidVersion===version)
const widget='com.kennowtech.curbside'
const names:Record<string,string>={
 'linux-x64':'Curbside-'+version+'.AppImage',
 'win32-x64':'Curbside Setup '+version+'.exe',
 android:'Curbside-'+feed.androidVersion+'.apk',
 plasma:widget+'-'+version+'.plasmoid'
}
for(const [id,name] of Object.entries(names))await checkBinary(join('dist',name),feed.files[id])
if(androidOnly){
 console.log('Android hotfix verified all four digests, unchanged desktops and calendars.')
 process.exit(0)
}
const work=mkdtempSync(resolve('dist','test-upgrade-'))
const original=globalThis.fetch
try{
 const active=join(work,widget)
 execFileSync('unzip',['-q',resolve('dist',widget+'-'+last.version+'.plasmoid'),'-d',active])
 assert.equal(widgetVersion(active),last.version)
 globalThis.fetch=(async()=>new Response(new ReadableStream({start(controller){
  controller.enqueue(new Uint8Array([80,75]))
  controller.error(new Error('interrupted'))
 }}))) as typeof fetch
 await assert.rejects(upgradeWidget(feed,work))
 assert.equal(widgetVersion(active),last.version)
 globalThis.fetch=(async()=>new Response('tampered')) as typeof fetch
 await assert.rejects(upgradeWidget(feed,work))
 assert.equal(widgetVersion(active),last.version)
 const served=new Map(Object.values(names).map(name=>[host+'releases/'+name,name]))
 globalThis.fetch=(async(url:string)=>{
  const name=served.get(url)
  assert(name)
  return new Response(Bun.file(join('dist',name)))
 }) as typeof fetch
 assert(await upgradeWidget(feed,work))
 assert.equal(widgetVersion(active),version)
 assert.equal(await upgradeWidget(feed,work),false)
 assert.equal(await upgradeWidget(last,work),false)
 // Manual checks must bypass a fresh cache and return one parseable result to QML.
 const home=join(work,'home')
 const installed=join(home,'.local/share/plasma/plasmoids',widget)
 mkdirSync(installed,{recursive:true})
 execFileSync('unzip',['-q',resolve('dist',names.plasma!),'-d',installed])
 const stub=join(work,'transport.ts')
 await Bun.write(stub,`globalThis.fetch=async(url:string)=>{
  if(url!==${JSON.stringify(host+'feed.json')}) throw Error('Unexpected endpoint')
  return new Response(process.env.BAD_FEED?'tampered':Bun.file('dist/feed.json'))
 }`)
 for(const bad of [false,true,false]){
  const output=execFileSync(process.execPath,['--preload',stub,join(installed,'contents/ui/report.cjs'),'--check-now'],
   {encoding:'utf8',env:{...process.env,HOME:home,XDG_DATA_HOME:join(home,'.local/share'),BAD_FEED:bad?'1':''}})
  assert.deepEqual(JSON.parse(output),{installed:version,softwareFailed:false,failed:bad})
 }
 console.log('U7 manual check, invalid signature and fresh-cache retry verified.')
 const launcher=join(work,'Curbside.AppImage')
 await Bun.write(launcher,'earlier version')
 assert(await appImage(feed,launcher,()=>true))
 assert(statSync(launcher).mode&0o100)
 await checkBinary(launcher,feed.files['linux-x64'])
 console.log('U4 verified four digests, Plasma tampering, upgrade, repeat and rollback, and executable AppImage replacement.')
}finally{
 globalThis.fetch=original
 rmSync(work,{recursive:true,force:true})
}
