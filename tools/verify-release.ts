// Run after signing. Exercise the same disk writes with a local transport and isolated paths.
import {execFileSync} from 'node:child_process'
import {join,resolve} from 'node:path'
import {mkdtempSync,rmSync,statSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {version} from '../package.json'
import {host,readSigned,checkBinary,appImage,newer} from '../src/updates'
import {upgradeWidget,widgetVersion} from '../src/plasma-report'

const key=await Bun.file('release.pub').text()
const last=readSigned(await Bun.file('calendar/feed.json').text(),key,1)
const feed=readSigned(await Bun.file('dist/feed.json').text(),key,last.revision+1)
assert.equal(feed.version,version)
assert(newer(version,last.version))
const widget='com.kennowtech.curbside'
const names:Record<string,string>={
 'linux-x64':'Curbside-'+version+'.AppImage',
 'win32-x64':'Curbside Setup '+version+'.exe',
 android:'Curbside-'+version+'.apk',
 plasma:widget+'-'+version+'.plasmoid'
}
for(const [id,name] of Object.entries(names))await checkBinary(join('dist',name),feed.files[id])
const work=mkdtempSync(resolve('dist','test-upgrade-'))
const original=globalThis.fetch
try{
 const active=join(work,widget)
 execFileSync('unzip',['-q',resolve('dist',widget+'-'+last.version+'.plasmoid'),'-d',active])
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
