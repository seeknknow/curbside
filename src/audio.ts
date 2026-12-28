import {ipcRenderer} from 'electron'
ipcRenderer.on('play',async(_,bytes:Uint8Array)=>{
 try{
  const context=new AudioContext()
  const samples=await context.decodeAudioData(new Uint8Array(bytes).buffer)
  const sound=context.createBufferSource()
  const gain=context.createGain()
  gain.gain.value=.75
  sound.buffer=samples
  sound.connect(gain).connect(context.destination)
  sound.onended=()=>ipcRenderer.send('ended')
  await context.resume()
  sound.start(0,0,30)
 }catch{ipcRenderer.send('bad-audio')}
})
