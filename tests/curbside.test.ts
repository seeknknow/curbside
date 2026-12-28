import {test,expect} from 'bun:test'
import {generateKeyPairSync,sign,createHash} from 'node:crypto'
import {routes,schedule,base,add,local} from '../src/schedule'
import {readSigned,checkBinary} from '../src/updates'
import streets from '../src/streets.json'
const next=(date:string,day:typeof routes[number]='Thursday',hour=10)=>schedule(day,{date,hour,minute:0})[0]
test('Z1 · offline lookup distinguishes sides and refuses ambiguity',()=>{
 expect(Object.keys(streets).length).toBeGreaterThan(300)
 expect(streets['EVERGLADE RD']['W6100s even']).toBe('Thursday')
 expect(streets['EVERGLADE RD']['W6100s odd']).toBe('Friday')
 expect(streets['ELLEN LN']['N1400s even']).toBe('Unknown')
 for(const blocks of Object.values(streets))for(const day of Object.values(blocks))expect([...routes,'Unknown']).toContain(day)
})
test('C1 · 2026 independently enumerated holiday moves',()=>{
 const shifts=['01-01','01-02','05-27','05-28','05-29','09-09','09-10','09-11','11-26','11-27','12-25']
 expect(base[0].shifted).toEqual(shifts.map(d=>'2026-'+d))
 for(let d='2026-01-01';d<'2027';d=add(d,1)){
  const day=routes[new Date(d).getUTCDay()-3]
  if(!day)continue
  const row=next(d,day)
  expect(row.date).toBe(add(d,Number(shifts.includes(d.slice(5)))))
  const cycle=Math.floor((Date.parse(d)-Date.parse('2026-01-07'))/604800000)%2===0
  expect(row.recycling).toBe(['2026-11-26','2026-11-27','2026-12-25'].includes(d)?null:cycle)
 }
})
test('C1 · Central time, daylight saving and expiry',()=>{
 expect(local(new Date('2026-07-02T04:10:00Z')).date).toBe('2026-07-01')
 expect(local(new Date('2026-12-30T05:59:00Z')).date).toBe('2026-12-29')
 expect(next('2026-12-27','Friday')).toMatchObject({date:'2027-01-02',moved:true,recycling:false})
 expect(next('2027-01-02')).toMatchObject({date:'2027-01-07',recycling:true})
 expect(next('2028-01-01')).toBeUndefined()
 expect(next('2026-05-30','Friday').recycling).toBe(true)
})
test('B1 · bulk holidays and cutoff',()=>{
 for(const d of ['01-01','05-28','09-10','11-26']){
  const date='2026-'+d
  expect(next(date).date).toBe(add(date,1))
  expect(next(date).deadline).toBe(add(date,-1))
 }
 expect(next('2026-12-30','Thursday',11).closed).toBe(false)
 expect(next('2026-12-30','Thursday',12).closed).toBe(true)
 expect(next('2026-12-24').moved).toBe(false)
})
test('U1 · reject tampering, stale revisions and wrong installer',async()=>{
 const pair=generateKeyPairSync('ed25519')
 const key=pair.publicKey.export({type:'spki',format:'pem'}).toString()
 const payload=JSON.stringify({revision:4,version:'0.1.0',calendars:base,files:{}})
 const raw=JSON.stringify({payload,signature:sign(null,Buffer.from(payload),pair.privateKey).toString('base64')})
 expect(readSigned(raw,key,3).revision).toBe(4)
 const old=JSON.stringify({revision:3,version:'0.1.0',calendars:base.slice(0,1),files:{}})
 const stale=JSON.stringify({payload:old,signature:sign(null,Buffer.from(old),pair.privateKey).toString('base64')})
 expect(()=>readSigned(stale,key,1)).toThrow('Missing baseline')
 expect(()=>readSigned(raw,key,5)).toThrow()
 expect(()=>readSigned(raw.replace('0.1.0','9.9.9'),key,1)).toThrow()
 const digest=createHash('sha512').update(await Bun.file('release.pub').bytes()).digest('base64')
 await checkBinary('release.pub',digest)
 await expect(checkBinary('release.pub','wrong')).rejects.toThrow()
})
test('P1 · no live GIS calls or address data in app',async()=>{
 const text=await Bun.file('out/main.cjs').text()
 expect(text).not.toMatch(/arcgis|ADDRESS_NUM|geolocation|\/home\//)
 expect(text).toContain('BEGIN PUBLIC KEY')
 expect(text).not.toContain('PRIVATE KEY')
})
