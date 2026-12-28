import {ipcRenderer} from 'electron'
declare const CURBSIDE_SCENES:Record<string,string>
const send=(value:string|Record<string,unknown>)=>ipcRenderer.send('action',value)
window.addEventListener('DOMContentLoaded',()=>{
 document.title='Curbside'
 const style=document.createElement('style')
 style.textContent=`
 :root{color-scheme:light dark;--bg:#fff8e9;--fg:#142d2c;--accent:#136b54;--selected:white;--line:color-mix(in srgb,var(--fg) 22%,transparent)}
 @media(prefers-color-scheme:dark){:root{--bg:#132338;--fg:#ecf6f2;--accent:#ffda80;--selected:#092921}}
 html{overflow:hidden;contain:paint;height:100%}
 body{margin:0;box-sizing:border-box;height:100vh;overflow:auto;border:1px solid var(--line);border-radius:15px;scrollbar-width:thin;background:var(--bg);color:var(--fg);font:14px/1.45 system-ui}
 header{margin:10px 10px 0;padding:13px;display:flow-root;border-radius:18px;background:linear-gradient(115deg,#193450,#185359);color:#fff7e5}
 header img{width:74px;height:74px;float:left;margin-right:13px}
 header small{font-size:11px;color:#ffdc84}header div{font-weight:600;font-size:13px}
 header button{color:white;background:#193450}button:hover,summary:hover{text-decoration:underline}
 article{border-inline-start:4px solid #efa33f}
 small{font-weight:650;letter-spacing:1.2px}
 h1{font-size:20px;margin:6px 0 2px;line-height:1.25}
 main{padding:14px 18px}section{display:flex;gap:5px}
 button,select{font:inherit;color:inherit;background:var(--bg);border:1px solid color-mix(in srgb,var(--fg) 55%,var(--bg));border-radius:16px;padding:7px;cursor:pointer}
 option{color:var(--fg);background:var(--bg)}
 button{flex:1;font-weight:600}button[aria-pressed=true]{background:var(--accent);color:var(--selected);border-color:currentColor}
 header button{float:right;border:1px solid #ffffff80;font-size:21px;line-height:1;padding:3px 8px}
 details{margin:10px 0}summary{cursor:pointer;font-weight:600}
 select{display:block;width:100%;margin:6px 0}
 article{background:var(--bg);border-radius:16px;padding:11px 13px;margin:12px 0}
 strong{font-size:16px}label{display:block;margin:8px 0;cursor:pointer}
 input{accent-color:var(--accent);vertical-align:middle;margin:0 8px 0 0;width:16px;height:16px}
 footer{font-size:12px;margin-top:8px}
 footer button{font:inherit;padding:2px 0;background:none;border:0;text-decoration:underline}
 article button{border:0;padding:4px 0 0;text-decoration:underline;background:none}
 .appearance{display:flex;align-items:center;justify-content:space-between;gap:12px;border-top:1px solid var(--line);margin:12px 0 0;padding-top:10px}
 .appearance select{width:auto;margin:0;padding:5px 8px}
 .alarms label{display:flex;align-items:center;gap:4px}
 input[type=time]{margin:0 0 0 auto;width:119px;height:30px;font:inherit;background:transparent;color:inherit;border:1px solid var(--line);border-radius:6px}
 .sounds{display:flex;gap:6px;align-items:center}
 .sounds select{width:54%}
 .alarms small{display:block;overflow-wrap:anywhere;letter-spacing:0;font-weight:400}
 dialog{width:min(285px,75vw);padding:20px;border:1px solid var(--line);border-radius:18px;background:var(--bg);color:var(--fg)}
 dialog::backdrop{background:#06182599}
 dialog button{width:100%;margin-top:6px}
 header .about{float:none;border:none;font:600 13px system-ui;color:#ffdc84;background:none;padding:4px 0}
 header :focus-visible{outline-color:white}
 :focus-visible{outline:2px solid var(--fg);outline-offset:2px}
 `
 document.head.append(style)
 function el<K extends keyof HTMLElementTagNameMap>(parent:HTMLElement,tag:K,text=''){
  const item=document.createElement(tag)
  item.textContent=text
  parent.append(item)
  return item
 }
 const head=el(document.body,'header')
 const dismiss=el(head,'button','×')
 dismiss.setAttribute('aria-label','Dismiss')
 dismiss.onclick=()=>send('dismiss')
 const scene=el(head,'img')
 scene.alt=''
 const about=el(head,'button','About Curbside')
 about.className='about'
 const info=el(document.body,'dialog')
 info.setAttribute('aria-labelledby','about-title')
 const heading=el(info,'strong')
 heading.id='about-title'
 el(info,'p','Made by KennowTech in Greenville, Wisconsin, with help from open-source contributors.')
 el(info,'p','Free of charge and obligation · MIT license. Independent of the Village of Greenville.')
 el(info,'button','Curbside website ↗').onclick=()=>send('website')
 el(info,'button','Source on GitHub ↗').onclick=()=>send('github')
 el(info,'button','Close').onclick=()=>info.close()
 about.onclick=()=>info.showModal()
 const title=el(head,'h1'),when=el(head,'div')
 const main=el(document.body,'main')
 const days=el(main,'section')
 const finder=el(main,'details')
 el(finder,'summary','Help me find my day · offline')
 el(finder,'div','Only your weekday is saved. No address leaves this device.')
 const street=el(finder,'select'),block=el(finder,'select')
 street.setAttribute('aria-label','Street')
 block.setAttribute('aria-label','Block and side')
 const hint=el(finder,'div')
 const box=el(main,'article')
 const bulk=el(box,'strong'),booking=el(box,'div')
 el(box,'div','One prepaid sticker per item at Village Hall.')
 el(box,'button','Village rules and fees ↗').onclick=()=>send('rules')
 const alarms=el(main,'details')
 alarms.className='alarms'
 el(alarms,'summary','Reminders and sound')
 function option(text:string,action:string,field:string){
  const label=el(alarms,'label'),check=el(label,'input')
  check.type='checkbox'
  check.onchange=()=>send(action)
  label.append(text)
  const time=el(label,'input')
  time.type='time'
  time.setAttribute('aria-label',text+' Central time')
  time.onchange=()=>{if(time.value)send({[field]:time.valueAsNumber/60000})}
  return (enabled:boolean,minute:number)=>{
   check.checked=enabled
   if(document.activeElement!==time)time.valueAsNumber=minute*60000
  }
 }
 const carts=option('Carts · day before','carts','cartMinute')
 const bookingReminder=option('Bulk · Tuesday','bulk','bulkMinute')
 const sounds=el(alarms,'div')
 sounds.className='sounds'
 const tone=el(sounds,'select')
 tone.setAttribute('aria-label','Reminder sound')
 tone.onchange=()=>{if(tone.value==='custom')send('choose-audio');else send({tone:tone.value})}
 el(sounds,'button','File…').onclick=()=>send('choose-audio')
 const test=el(sounds,'button','Test')
 test.onclick=()=>send('preview')
 const audioInfo=el(alarms,'small')
 const appearance=el(main,'label','Appearance')
 appearance.className='appearance'
 const theme=el(appearance,'select')
 theme.onchange=()=>send(theme.value)
 const update=el(main,'button','Check for updates')
 const release=el(main,'button','View GitHub release ↗')
 release.onclick=()=>send('releases')
 const settings=el(main,'details')
 el(settings,'summary','Update settings')
 function toggle(title:string,action:string){
  const label=el(settings,'label'),box=el(label,'input')
  box.type='checkbox'
  box.onchange=()=>send(action)
  label.append(' '+title)
  return box
 }
 const calendar=toggle('Update calendar automatically','toggle-calendar')
 const software=toggle('Install software automatically','toggle-software')
 el(settings,'p','Otherwise, checks show a link to the release. Turn both off for manual checks only.')
 const notice=el(main,'div')
 notice.setAttribute('role','status')
 const foot=el(main,'footer','Central time · Greenville, WI · ')
 const support=el(foot,'button','Optional support ↗')
 support.onclick=()=>send('support')
 ipcRenderer.on('state',(_,s)=>{
  update.onclick=()=>send(s.ready?'restart':'check-now')
  calendar.checked=s.calendar
  software.checked=s.software
  release.hidden=!s.available
  release.textContent='View '+s.available+' on GitHub ↗'
  update.disabled=s.busy||!s.canCheck
  update.textContent=s.ready?'Restart to install':s.busy?'Checking…':'Check for updates'
  notice.setAttribute('aria-live','polite')
  notice.textContent=s.status
  about.textContent='About Curbside · '+s.version
  heading.textContent='Curbside '+s.version
  if(!theme.length)for(const [key,name] of Object.entries<string>(s.themeNames))theme.add(new Option(name,key))
  theme.value=s.theme
  for(const key of ['bg','fg','accent','selected'])document.documentElement.style.setProperty('--'+key,s.palette[key]||'')
  scene.src=CURBSIDE_SCENES[s.scene]
  title.textContent=s.title
  when.textContent=s.when
  bulk.textContent='Bulk pickup · '+s.bulk
  booking.textContent=s.booking
  carts(s.remind,s.cartMinute)
  bookingReminder(s.bulkReminder,s.bulkMinute)
  if(!tone.length)for(const [key,name] of Object.entries<string>(s.tones))tone.add(new Option(name,key))
  tone.value=s.tone
  test.disabled=s.tone==='silent'
  test.textContent=s.playing?'Stop':'Test'
  audioInfo.textContent=s.warning||(s.tone==='custom'?s.audioName+' · ':'')+'Central time · Up to 30 seconds of audio'
  if(!days.children.length){
   for(const day of s.routes){
    const b=el(days,'button',day)
    b.onclick=()=>send(day)
   }
   street.add(new Option('Choose your street',''))
   for(const name of Object.keys(s.streets))street.add(new Option(name,name))
   block.hidden=true
   block.style.display='none'
   street.onchange=()=>{
    hint.textContent=''
    block.replaceChildren(new Option('Choose your block and side',''))
    block.hidden=!street.value
    block.style.display=street.value?'block':'none'
    for(const [name,day] of Object.entries<string>(s.streets[street.value]??{}))
     block.add(new Option(name+' · '+day,day))
    if(block.length===2){block.selectedIndex=1;block.dispatchEvent(new Event('change'))}
   }
   block.onchange=()=>{
    if(s.routes.includes(block.value)){
     hint.textContent='Collection day set to '+block.value+'.'
     send(block.value)
    }else hint.textContent=block.value?'Call Public Works at 920-757-7276 to confirm.':''
   }
  }
  for(const button of Array.from(days.children))button.setAttribute('aria-pressed',String(button.textContent===s.day))
 })
})
