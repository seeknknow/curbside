import {test,expect} from 'bun:test'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {updatePlan,host,readSigned} from '../src/updates'

test('U11 · manual checks and calendar preferences never imply installation',()=>{
 for(const calendar of [true,false])for(const software of [true,false])for(const manual of [true,false]){
  const plan=updatePlan(calendar,software,manual)
  expect(plan.check).toBe(calendar||software||manual)
  expect(plan.dates).toBe(calendar||manual)
  expect(plan.install).toBe(software&&!manual)
 }
})

test('U11 · real Plasma helper only fetches a package after separate consent',async()=>{
 const home=mkdtempSync(join(tmpdir(),'curbside-policy-'))
 try{
  const data=join(home,'.local/share'),dir=join(data,'plasma/plasmoids/com.kennowtech.curbside')
  mkdirSync(dir,{recursive:true})
  const pub=await Bun.file('release.pub').text()
  const feed=readSigned(await Bun.file('calendar/feed.json').text(),pub,1)
  await Bun.write(join(dir,'metadata.json'),JSON.stringify({KPlugin:{Id:'com.kennowtech.curbside',Version:'0.0.1'}}))
  const build=await Bun.build({entrypoints:['src/plasma-report.ts'],target:'bun',format:'cjs',define:{'process.env.CURBSIDE_PUBLIC_KEY':JSON.stringify(pub)}})
  expect(build.success).toBe(true)
  const path=join(dir,'report.cjs'),stub=join(home,'transport.ts')
  await Bun.write(path,build.outputs[0])
  await Bun.write(stub,`globalThis.fetch=async(url)=>{
    if(url===${JSON.stringify(host+'feed.json')})return new Response(Bun.file('calendar/feed.json'))
    await Bun.write(${JSON.stringify(join(home,'request'))},url)
    throw Error('interrupted')
  }`)
  const run=(...args:string[])=>execFileSync(process.execPath,['--preload',stub,path,...args],
    {encoding:'utf8',env:{...process.env,HOME:home,XDG_DATA_HOME:data}})
  const requested=Bun.file(join(home,'request'))
  run('--sync')
  expect(JSON.parse(run())).toMatchObject({available:feed.version,revision:feed.revision,softwareFailed:false})
  expect(JSON.parse(run('--check-now','--install-software')).available).toBe(feed.version)
  expect(await requested.exists()).toBe(false)
  run('--sync','--install-software','--skip-calendar')
  expect(await Bun.file(join(home,'request')).text()).toBe(host+'releases/com.kennowtech.curbside-'+feed.version+'.plasmoid')
  expect(JSON.parse(run())).toMatchObject({installed:'0.0.1',softwareFailed:true,revision:feed.revision})
 }finally{rmSync(home,{recursive:true,force:true})}
})
