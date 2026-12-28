// Run in Electron with a disposable --user-data-dir and --open after the app build.
import {app,nativeTheme,screen,BrowserWindow} from 'electron'
import {writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const wait=(ms:number)=>new Promise(r=>setTimeout(r,ms))
;(app as typeof app & {setAppPath(path:string):void}).setAppPath(process.cwd())
app.once('browser-window-created',(_,w)=>{
 w.once('show',async()=>{
 try{
  await wait(600)
  assert.equal(nativeTheme.themeSource,process.argv.includes('--retest')?'light':'system')
  const bounds=w.getBounds()
  const area=screen.getDisplayMatching(bounds).workArea
  console.log(bounds,area)
  assert(Math.min(Math.abs(bounds.y-area.y),Math.abs(area.y+area.height-bounds.y-bounds.height))<110)
  const hadFocus=w.isFocused()
  for(const mode of process.argv.includes('--retest')?['light','system']:['system','light','dark','light']){
   const wc=w.webContents
   if(nativeTheme.themeSource!==mode)
    await wc.executeJavaScript("constThemeChange("+JSON.stringify(mode)+");function constThemeChange(mode){const select=document.querySelector('.appearance select');select.value=mode;select.dispatchEvent(new Event('change'))}")
   await wait(400)
   const result=await wc.executeJavaScript("({mode:document.querySelector('.appearance select').value,bg:getComputedStyle(document.body).backgroundColor,height:document.body.scrollHeight,visible:document.body.clientHeight})")
   console.log(result,nativeTheme.themeSource)
   assert.equal(result.mode,mode)
   assert.equal(nativeTheme.themeSource,mode)
   const img=await wc.capturePage()
   writeFileSync('scratch/'+mode+'.png',img.toPNG())
   const pixels=img.toBitmap()
   console.log('alpha',pixels[3],pixels[4*Math.round(img.getSize().width/2+img.getSize().width*6)+3])
   assert(pixels[3]<20)
   assert(Math.abs(pixels[4*Math.round(img.getSize().width/2+img.getSize().width*6)+3]-230)<3)
  }
  const focus=new BrowserWindow({width:160,height:160,show:false,skipTaskbar:true,alwaysOnTop:true})
  await focus.loadURL('about:blank')
  focus.show()
  await wait(500)
  focus.focus()

  await wait(400)
  console.log('focus',focus.isFocused(),w.isFocused(),w.isVisible())
  if(!hadFocus&&!focus.isFocused()){
   console.log('No desktop focus grant, exercising blur handler directly')
   w.emit('blur')
   await wait(100)
  }
  assert(!w.isVisible())
  console.log('focus loss dismissed popup')
  app.exit(0)
 }catch(e){console.error(e);app.exit(1)}
 })
})
require(process.cwd()+'/out/main.cjs')
