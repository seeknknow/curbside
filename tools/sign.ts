import {sign,createHash} from 'node:crypto'
import {readSigned,checkBinary,newer} from '../src/updates'
import {base} from '../src/schedule'
import {version} from '../package.json'
const [revision,file,...reviewed]=Bun.argv.slice(2)
if(!file||!Number.isSafeInteger(+revision))throw Error('Usage: bun tools/sign.ts REVISION PRIVATE_KEY_PATH [--android-only | REVIEWED_CALENDAR_JSON ...]')
const prior=readSigned(await Bun.file('calendar/feed.json').text(),await Bun.file('release.pub').text(),1)
if(+revision<=prior.revision)throw Error('Increase the feed revision')
const androidVersion=(await Bun.file('android/AndroidManifest.xml').text()).match(/android:versionName="(\d+\.\d+\.\d+)"/)?.[1]
const androidOnly=reviewed.length===1 && reviewed[0]==='--android-only'
if(androidOnly)reviewed.pop()
if(!androidVersion||!newer(androidVersion,prior.androidVersion??prior.version))throw Error('Increase Android version')
if(androidOnly ? version!==prior.version : !newer(version,prior.version)||androidVersion!==version)
 throw Error('Check desktop and Android release versions')
if(!newer('1.0.0',version)&&!prior.calendars.some(c=>c.year===2027))
 throw Error('Hold 1.0 until the reviewed 2027 calendar is in the signed feed')
const files:Record<string,string>={}
const sums=[]
for(const [platform,name] of [['linux-x64','Curbside-'+version+'.AppImage'],['win32-x64','Curbside Setup '+version+'.exe'],['plasma','com.kennowtech.curbside-'+version+'.plasmoid'],['android','Curbside-'+androidVersion+'.apk']]){
 const path='dist/'+name
 const contents=await Bun.file(path).bytes()
 const digest=createHash('sha512').update(contents).digest('base64')
 if(platform.endsWith('-x64')){
 const yml=await Bun.file('dist/latest'+(platform==='linux-x64'?'-linux':'')+'.yml').text()
 if(!yml.includes('sha512: '+digest)||!yml.includes('url: '+name))throw Error('Check builder metadata')
 }
 if(androidOnly&&platform!=='android'&&digest!==prior.files[platform])throw Error('Desktop binary changed')
 files[platform]=digest
 sums.push(createHash('sha256').update(contents).digest('hex')+'  '+name)
 await checkBinary(path,digest)
}
const calendars=new Map([...base,...prior.calendars].map(c=>[c.year,c]))
for(const p of reviewed){
 const cal=await Bun.file(p).json()
 if(cal.year===2027)throw Error('Publish the reviewed 2027 calendar through calendar-update.ts first')
 calendars.set(cal.year,cal)
}
const payload=JSON.stringify({revision:+revision,version,androidVersion,calendars:androidOnly?prior.calendars:[...calendars.values()],files})
const signature=sign(null,Buffer.from(payload),await Bun.file(file).text()).toString('base64')
const raw=JSON.stringify({payload,signature})
readSigned(raw,await Bun.file('release.pub').text(),+revision)
await Bun.write('dist/feed.json',raw)
await Bun.write('dist/SHA256SUMS',sums.join('\n')+'\n')
console.log('Verified signed feed revision',revision)
export {}
