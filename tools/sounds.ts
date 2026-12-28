import {writeFileSync} from 'node:fs'
const rate=24000
// Note frequency, onset and decay in seconds. Sine partials with a short attack.
const scores={
 chime:[[659,0,.44],[988,.25,.56]],
 rise:[[440,0,.24],[554,.18,.25],[659,.36,.3],[880,.58,.52]],
 bell:[[784,0,.23],[1046,.14,.28],[784,.68,.23],[1046,.82,.34]]
}
export function sounds(dir:string){
 for(const [name,notes] of Object.entries(scores)){
  const frames=Math.round(rate*Math.max(...notes.map(([,start,decay])=>start+5*decay)))
  const wav=Buffer.alloc(44+frames*2)
  wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8)
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22)
  wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34)
  wav.write('data',36);wav.writeUInt32LE(frames*2,40)
  for(let i=0;i<frames;i++){
   let value=0
   for(const [hz,start,decay] of notes){
    const t=i/rate-start
    if(t<0)continue
    const phase=2*Math.PI*hz*t
    value+=Math.min(1,t/.012)*Math.exp(-t/decay)*(Math.sin(phase)+.18*Math.sin(phase*2.01))
   }
   wav.writeInt16LE(Math.round(8300*value*Math.min(1,(frames-i)/480)),44+2*i)
  }
  writeFileSync(dir+'/'+name+'.wav',wav)
 }
}
