import {expect,test} from 'bun:test'
import {readSigned} from '../src/updates'
import {schedule,routes} from '../src/schedule'
test('C27 · signed Thanksgiving routes and bulk booking',async()=>{
 const {calendars}=readSigned(await Bun.file('calendar/feed.json').text(),await Bun.file('release.pub').text(),9)
 const rows=routes.map(day=>schedule(day,{date:'2027-11-24',hour:11,minute:59},calendars)[0])
 expect(rows.map(r=>r.date)).toEqual(['2027-11-24','2027-11-26','2027-11-27'])
 expect(rows.map(r=>r.recycling)).toEqual([true,true,true])
 expect(rows[1].deadline).toBe('2027-11-24')
 expect(rows[1].closed).toBe(false)
 expect(schedule('Thursday',{date:'2027-11-24',hour:12,minute:0},calendars)[0].closed).toBe(true)
})
