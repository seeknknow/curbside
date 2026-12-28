import {expect,test} from 'bun:test'
import {createHash} from 'node:crypto'
import {plan} from '../tools/calendar-update'
import {readSigned} from '../src/updates'
import {add} from '../src/schedule'

test('U3 · calendar release preserves signed application metadata and requires matching evidence',async()=>{
 const prior=readSigned(await Bun.file('calendar/feed.json').text(),await Bun.file('release.pub').text(),1)
 const pdf=Buffer.from('synthetic test fixture only')
 const fixture={year:2027,source:'https://www.greenvillewi.gov/test.pdf',hash:createHash('sha256').update(pdf).digest('hex'),
  recycling:Array.from({length:26},(_,i)=>add('2027-01-06',14*i)),shifted:['2027-01-01'],uncertain:[] as string[]}
 const next=plan(prior,fixture,structuredClone(fixture),pdf)
 expect(next.revision).toBe(prior.revision+1)
 expect(next.calendars[0]).toEqual(prior.calendars[0])
 expect(next.files).toEqual(prior.files)
 expect(next.version).toEqual(prior.version)
 expect(()=>plan(next,fixture,fixture,pdf)).toThrow()
 expect(()=>plan(prior,fixture,{...fixture,shifted:[]},pdf)).toThrow()
 expect(()=>plan(prior,fixture,fixture,Buffer.from('changed'))).toThrow()
 for(const change of [{uncertain:['2027-01-01']},{shifted:['2027-01-03']},{recycling:fixture.recycling.slice(4)},{source:'https://example.org/test.pdf'}]){
  const invalid={...fixture,...change}
  expect(()=>plan(prior,invalid,invalid,pdf)).toThrow()
 }
})
