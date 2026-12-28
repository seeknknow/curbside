import {test,expect} from 'bun:test'
import {clockTime,due} from '../src/alarm'
import {schedule,add} from '../src/schedule'
import {createHash} from 'node:crypto'
test('A1 · minute, resume, once per date and no expired reminders',()=>{
 const today='2026-05-29', tomorrow=add(today,1)
 const friday=schedule('Friday',{date:today,hour:23,minute:0})[0]
 expect(friday.date).toBe('2026-05-30')
 const alarm=(minute:number,at=1380,last?:string)=>due(true,minute,at,tomorrow,friday.date,last)
 expect(alarm(1379)).toBe(false)
 expect(alarm(1380)).toBe(true)
 expect(alarm(1420)).toBe(true)
 expect(alarm(1420,1380,tomorrow)).toBe(false)
 expect(alarm(1440)).toBe(false)
 expect(alarm(0,0)).toBe(true)
 expect(alarm(1394,1395)).toBe(false)
 expect(alarm(1395,1395)).toBe(true)
 expect(due(false,1380,1380,tomorrow,tomorrow,undefined)).toBe(false)
 expect(due(true,1380,1380,tomorrow,undefined,undefined)).toBe(false)
 expect([0,720,1380,1439].map(clockTime)).toEqual(['12:00 AM','12:00 PM','11:00 PM','11:59 PM'])
})
test('A2 · distinct, audible, bounded PCM sounds',async()=>{
 const sums=new Set<string>()
 for(const name of ['chime','rise','bell']){
  const b=Buffer.from(await Bun.file('out/'+name+'.wav').bytes())
  expect(b.toString('ascii',0,4)).toBe('RIFF')
  expect(b.readUInt32LE(40)).toBe(b.length-44)
  let peak=0
  for(let i=44;i<b.length;i+=2)peak=Math.max(peak,Math.abs(b.readInt16LE(i)))
  expect(peak).toBeGreaterThan(4000)
  expect(peak).toBeLessThan(32000)
  sums.add(createHash('sha256').update(b).digest('hex'))
 }
 expect(sums.size).toBe(3)
})
