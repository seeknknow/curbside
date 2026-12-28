export function updateLabel(enabled:boolean,paused:boolean,busy:boolean,result:string){
 if(!enabled)return 'Preview · offline calendar'
 if(busy)return 'Checking for updates…'
 return result||(paused?'Automatic checks paused':'Ready to check for updates')
}

function luminance(rgb:string){
 const [r,g,b]=rgb.split(',').map(value=>{
  const c=Number(value)/255
  return c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4
 })
 return 0.2126*r+0.7152*g+0.0722*b
}
export function contrast(a:string,b:string){
 const x=luminance(a),y=luminance(b)
 return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)
}
export function systemColors(text:string){
 const palette:Record<string,string>={}
 for(const [section,bg,fg] of [['Window','bg','fg'],['Selection','accent','selected']]){
  const group=text.split('[Colors:'+section+']')[1]?.split('[')[0]??''
  function read(key:string){
   const entry=group.split(/\r?\n/).find(line=>line.startsWith(key+'='))?.split('=')[1]
   if(entry&&/^\d{1,3},\d{1,3},\d{1,3}$/.test(entry)&&entry.split(',').every(c=>Number(c)<=255))return entry
  }
  const surface=read('BackgroundNormal')
  if(!surface)continue
  const preferred=read('ForegroundNormal')
  const ink=preferred&&contrast(surface,preferred)>=4.5?preferred:
   contrast(surface,'0,0,0')>=4.5?'0,0,0':'255,255,255'
  palette[bg]='rgb('+surface+')'
  palette[fg]='rgb('+ink+')'
 }
 return palette
}
