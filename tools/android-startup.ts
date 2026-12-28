// Run against an already installed APK on an isolated test device.
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const serial=Bun.argv[2]
if(!serial)throw Error('Pass an explicit adb device serial')
const pkg='com.kennowtech.curbside'
const adb=(...args:string[])=>execFileSync('adb',['-s',serial,'shell',...args],{encoding:'utf8'})
const version=adb('dumpsys','package',pkg).match(/versionName=([^\s]+)/)?.[1]
const api=Number(adb('getprop','ro.build.version.sdk'))
assert.equal(api,37,'Use an Android 17 test device')
assert(version)
for(let i=0;i<7;i++){
 const out=adb('am','start','-S','-W','-n',pkg+'/.Main')
 assert.match(out,/Status: ok/)
 // A failed launch can still report Status: ok. Verify the actual foreground UI.
 await Bun.sleep(1100)
 assert(execFileSync('adb',['-s',serial,'exec-out','uiautomator','dump','/dev/tty'],{encoding:'utf8'}).includes('About · '+version), 'Main screen did not render')
 assert.match(adb('cmd','jobscheduler','get-job-state',pkg,'72'),/waiting|ready|active|pending/)
 console.log(version,'API',api,'cold start',i+1,'passed')
}
