import {createHash,sign} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import {add,type Calendar} from '../src/schedule'
import {host,readSigned,type Feed} from '../src/updates'

// A calendar release must never change a program version or its installer hashes.
export function plan(previous:Feed, candidate:Calendar, review:Calendar, pdf:Uint8Array){
 const {year,source,hash,recycling,shifted,uncertain}=candidate
 if(year!==2027 || !isDeepStrictEqual(candidate,review) ||
    !isDeepStrictEqual(candidate,{year,source,hash,recycling,shifted,uncertain})) throw Error('Calendar review mismatch')
 const url=new URL(source)
 if(url.origin!=='https://www.greenvillewi.gov'||url.username||url.password||
    !/\.pdf$/i.test(url.pathname)||createHash('sha256').update(pdf).digest('hex')!==hash) throw Error('Source mismatch')
 if(previous.calendars.some(c=>c.year===year&&c.hash===hash))throw Error('Already released')
 if(uncertain.length||recycling.length<25||recycling.length>27)throw Error('Unverified dates')
 for(const [i,d] of recycling.entries()){
  if(d<'2026-12-30'||d>'2027-12-31'||new Date(d).getUTCDay()!==3||
     (i>0&&add(recycling[i-1],14)!==d))throw Error('Unexpected recycling week')
 }
 if(new Set(shifted).size!==shifted.length||shifted.some(d=>!d.startsWith('2027-')||
    ![3,4,5].includes(new Date(d).getUTCDay())||add(d,0)!==d))throw Error('Unexpected holiday move')
 return {...previous,revision:previous.revision+1,calendars:[...previous.calendars.filter(c=>c.year!==year),candidate]}
}

if(import.meta.main){
 const key=await Bun.file('release.pub').text()
 const prior=await Bun.file('calendar/feed.json').text()
 const live=await fetch(host+'feed.json',{redirect:'error',signal:AbortSignal.timeout(20000)})
 if(!live.ok||await live.text()!==prior)throw Error('Reconcile published feeds first')
 const previous=readSigned(prior,key,1)
 const c=await Bun.file('scratch/2027.candidate.json').json()
 const verified=await Bun.file('scratch/2027.review.json').json()
 const pdf=await Bun.file('scratch/2027.pdf').bytes()
 const next=plan(previous,c,verified,pdf)
 const payload=JSON.stringify(next)
 const keyPath=Bun.argv[2]
 if(!keyPath)throw Error('Provide the path to the external signing key')
 const signature=sign(null,Buffer.from(payload),await Bun.file(keyPath).text()).toString('base64')
 const raw=JSON.stringify({payload,signature})
 readSigned(raw,key,next.revision)
 await Bun.write('scratch/verified-feed.json',raw)
 console.log('Staged calendar revision',next.revision,c.hash)
}
