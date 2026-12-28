import {sounds} from './sounds'
import {cpSync,mkdirSync,mkdtempSync,renameSync} from 'node:fs'
import {resolve} from 'node:path'
import {icon} from './icons'
import streets from '../src/streets.json'
import meta from '../plasma/metadata.json'
mkdirSync('dist',{recursive:true})
const root=mkdtempSync(resolve('dist','plasma-'))
cpSync('plasma',root,{recursive:true})
const ui=root+'/contents/ui/'
sounds(ui)
const alarm=new Bun.Transpiler({loader:'ts'}).transformSync(await Bun.file('src/alarm.ts').text())
await Bun.write(ui+'Alarm.js','.pragma library\nvar version = '+JSON.stringify(meta.KPlugin.Version)+'\n'+alarm.replace(/^export /gm,'').replace('const tones','var tones'))
for(const name of ['trash','both','choose','unknown'])await Bun.write(ui+name+'.png',icon(name,96))
await Bun.write(ui+'Streets.js','.pragma library\nvar index = '+JSON.stringify(streets)+'\n')
for(const name of ['trash','both','choose','unknown'])await Bun.write(ui+name+'-scene.png',icon(name,192))
const result=await Bun.build({entrypoints:['src/plasma-report.ts'],target:'node',format:'cjs',outdir:ui,naming:'report.cjs',define:{'process.env.CURBSIDE_PUBLIC_KEY':JSON.stringify(await Bun.file('release.pub').text())}})
if(!result.success)throw new AggregateError(result.logs)
const archive=meta.KPlugin.Id+'-'+meta.KPlugin.Version+'.plasmoid'
const zip=Bun.spawnSync(['zip','-qr','preview.zip','metadata.json','contents'],{cwd:root})
if(zip.exitCode!==0)throw Error(zip.stderr.toString())
renameSync(root+'/preview.zip','dist/'+archive)
console.log(root,'dist/'+archive)
