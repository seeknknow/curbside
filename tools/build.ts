import {sounds} from './sounds'
import {icon} from './icons'
import {mkdirSync} from 'node:fs'
mkdirSync('out',{recursive:true})
sounds('out')
for(const name of ['both','trash','unknown','choose'])await Bun.write('out/'+name+'.png',icon(name,64))
await Bun.write('out/icon.png',icon('both',512))
const key=await Bun.file('release.pub').text()
const result=await Bun.build({entrypoints:['src/main.ts'],outdir:'out',naming:'[name].cjs',target:'node',format:'cjs',external:['electron','electron-updater'],define:{'process.env.CURBSIDE_PUBLIC_KEY':JSON.stringify(key)}})
if(!result.success)throw new AggregateError(result.logs)
const scenes=Object.fromEntries(['both','trash','choose','unknown'].map(key=>[key,'data:image/png;base64,'+Buffer.from(icon(key,192)).toString('base64')]))
const panel=await Bun.build({entrypoints:['src/panel.ts','src/audio.ts'],outdir:'out',naming:'[name].cjs',target:'browser',define:{CURBSIDE_SCENES:JSON.stringify(scenes)},format:'cjs',external:['electron']})
if(!panel.success)throw new AggregateError(panel.logs)
export {}
