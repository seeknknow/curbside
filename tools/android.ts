import {execFileSync} from 'node:child_process'
import {mkdirSync,cpSync,mkdtempSync,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
const version=(await Bun.file('android/AndroidManifest.xml').text()).match(/android:versionName="(\d+\.\d+\.\d+)"/)?.[1]
if(!version)throw Error('Invalid Android version')
import {sounds} from './sounds'
import {icon} from './icons'
const {JAVA_HOME:j,KOTLIN_HOME:k,ANDROID_JAR:jar,BUILD_TOOLS:b,ANDROID_KEYSTORE:keystore,ANDROID_PASS_FILE:pass}=process.env
const unsigned=Bun.argv.includes('--unsigned')
if(!j||!k||!jar||!b||(!unsigned&&(!keystore||!pass)))throw Error('See android/README.md for build inputs')
const run=(cmd:string,args:string[],cwd=process.cwd())=>execFileSync(cmd,args,{cwd,stdio:'inherit'})
mkdirSync('dist',{recursive:true})
const d=mkdtempSync(resolve('dist/android-')),apk=resolve('dist/Curbside-'+version+'.apk')
console.log(d)
cpSync('android/res',d+'/res',{recursive:true})
for(const path of ['/assets','/res/raw','/res/drawable-nodpi','/classes','/dex'])mkdirSync(d+path)
sounds(d+'/res/raw')
for(const name of ['trash','both','unknown','choose'])await Bun.write(d+'/res/drawable-nodpi/'+name+'.png',icon(name,192))
for(const name of ['src/streets.json','src/2026.json','src/2027.json','release.pub'])cpSync(name,d+'/assets/'+name.split('/').pop())
run(b+'/aapt2',['compile','--dir',d+'/res','-o',d+'/res.zip'])
run(b+'/aapt2',['link','-I',jar,'--manifest','android/AndroidManifest.xml','--java',d+'/java','-A',d+'/assets','-o',d+'/app.apk',d+'/res.zip'])
run(j+'/bin/javac',['--release','8','-d',d+'/classes',d+'/java/com/kennowtech/curbside/R.java'])
run(k+'/bin/kotlinc',['android/src','-jvm-target','1.8','-classpath',jar+':'+d+'/classes','-d',d+'/code.jar'])
run(j+'/bin/jar',['uf',d+'/code.jar','-C',d+'/classes','.'])
run(b+'/d8',['--min-api','33','--lib',jar,'--output',d+'/dex',d+'/code.jar',k+'/lib/kotlin-stdlib.jar'])
run('zip',['-q',d+'/app.apk',...readdirSync(d+'/dex').filter(n=>n.endsWith('.dex'))],d+'/dex')
run(b+'/zipalign',['-f','4',d+'/app.apk',d+'/aligned.apk'])
if(unsigned){
 const output=apk.replace(/\.apk$/,'.unsigned.apk')
 cpSync(d+'/aligned.apk',output)
 console.log('Unsigned build for inspection only:',output)
}else if(keystore&&pass){
run(b+'/apksigner',['sign','--ks',keystore,'--ks-pass','file:'+pass,'--out',apk,d+'/aligned.apk'])
run(b+'/apksigner',['verify','--verbose',apk])
}
