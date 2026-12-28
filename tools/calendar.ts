import {PNG} from 'pngjs'
import {createHash} from 'node:crypto'
import {mkdirSync} from 'node:fs'
const page='https://www.greenvillewi.gov/department/garbage_and_recycling.php'
const html=await (await fetch(page)).text()
const matches=[...html.matchAll(/href\s*=\s*"([^"]+\.pdf[^"]*)"[^>]*>\s*(20\d\d) Curbside Pick-Up and Holiday Schedule/gi)]
if(!matches.length)throw Error('Calendar link changed')
mkdirSync('scratch',{recursive:true})
function run(cmd:string[]){
 const r=Bun.spawnSync(cmd,{maxBuffer:32000000})
 if(r.exitCode)throw Error(cmd[0]+' failed')
 return r.stdout
}
for(const [,href,yr] of matches){
 const url=new URL(href,page)
 if(url.origin!==new URL(page).origin||url.username||url.password)throw Error('Review new source')
 let pdf=await fetch(url,{redirect:'manual'})
 if(pdf.status===302){
  const target=new URL(pdf.headers.get('location')!)
  if(!target.href.startsWith('https://cms3.revize.com/revize/greenvillenew/'))throw Error('Review new document host')
  pdf=await fetch(target,{redirect:'error'})
 }
 if(!pdf.ok)throw Error('PDF unavailable')
 const bytes=await pdf.arrayBuffer()
 if(bytes.byteLength>16000000)throw Error('Unexpected document size')
 const hash=createHash('sha256').update(new Uint8Array(bytes)).digest('hex')
 const file='scratch/'+yr+'.pdf'
 await Bun.write(file,bytes)
 for(const p of [1,2])run(['pdftoppm','-f',String(p),'-scale-to',p===1?'1640':'2100','-singlefile','-png',file,'scratch/page'+p])
 const {width,data}=PNG.sync.read(Buffer.from(await Bun.file('scratch/page1.png').bytes()))
 const first=run(['tesseract','scratch/page1.png','stdout']).toString()
 const second=run(['tesseract','scratch/page2.png','stdout']).toString()
 await Bun.write('scratch/'+yr+'.txt',first+'\n'+second)
 const yellow:string[]=[],blue:string[]=[]
 for(let d=new Date(yr+'-01-01');d.getUTCFullYear()===+yr;d.setUTCDate(d.getUTCDate()+1)){
  const m=d.getUTCMonth(),w=d.getUTCDay(),row=Math.floor((d.getUTCDate()-1+new Date(Date.UTC(+yr,m,1)).getUTCDay())/7)
  const x=Math.round(180+317.5*(m%3)+39.75*w),y=Math.round(318+259*Math.floor(m/3)+28.8*row)
  let gold=0,sky=0
  for(let i=x+5;i<x+34;i++)for(let j=y+5;j<y+24;j++){
   const k=4*(j*width+i),r=data[k],g=data[k+1],b=data[k+2]
   if(r>185&&g>180&&b<130)gold++
   if(r<95&&g>75&&b>155)sky++
  }
  const date=d.toISOString().slice(0,10)
  if(gold>240)yellow.push(date)
  if(sky>240)blue.push(date)
 }
 const add=(s:string,n:number)=>new Date(Date.parse(s)+n*86400000).toISOString().slice(0,10)
 const recycling=[...new Set(yellow.map(s=>add(s,3-new Date(s).getUTCDay())))]
 const bulk=second.match(/bulky pickup will occur on Friday/gi)?.length
 console.log(yr,yellow.length,recycling.length,blue,bulk)
 if(!first.includes(yr)||!first.match(/every Thursday/i)||!second.includes(yr)||blue.length!==6||!bulk||recycling.length<25||recycling.length>27||recycling.some((d,i)=>i>0&&Date.parse(d)-Date.parse(recycling[i-1])!==14*86400000))throw Error('Review layout or cadence')
 const shifted:string[]=[]
 for(const date of blue){
  const h=new Date(date).getUTCDay()
  if(h===0||h===6)continue
  for(let w=Math.max(h,3);w<=5;w++)shifted.push(new Date(Date.parse(date)+(w-h)*86400000).toISOString().slice(0,10))
 }
 if(shifted.filter(d=>new Date(d).getUTCDay()===4).length!==bulk)throw Error('Bulk exception mismatch')
 const uncertain:string[]=[]
 for(const week of recycling)for(const n of [0,1,2]){
  const date=add(week,n)
  if(!date.startsWith(yr))continue
  if(!yellow.includes(date)){
   if(!shifted.includes(date))throw Error('Missing regular recycling marker '+date)
   if(!yellow.includes(add(date,1)))uncertain.push(date)
  }
 }
 const candidate={year:+yr,source:url.href,hash,recycling,shifted,uncertain}
 await Bun.write('scratch/'+yr+'.candidate.json',JSON.stringify(candidate,null,2)+'\n')
 console.log('Review both pages before signing',hash)
}
export {}
