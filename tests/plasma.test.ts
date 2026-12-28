import {test,expect} from 'bun:test'
import {report} from '../src/plasma-report'
import {schedule,routes,add} from '../src/schedule'

test('K2 · Plasma matches desktop for every 2026 and 2027 day and route, including rollover',()=>{
 for(let date='2026-01-01';date<='2028-01-01';date=add(date,1)){
  const now={date,hour:12,minute:0}
  const {days}=report(now)
  for(const day of routes){
   const expected=schedule(day,now)
   expect(days[day].map(({when,bookBy,pickup,...row})=>row)).toEqual(expected)
  }
 }
})
test('K2 · bulk reminder and cutoff use distinct Central time boundaries',()=>{
 const time=(date:string,hour:number)=>report({date,hour,minute:0})
 expect(time('2026-11-24',17).minute).toBe(1020)
 const tue=time('2026-11-24',18)
 expect(tue.minute).toBe(1080)
 expect(tue.days.Thursday[0].deadline).toBe(tue.tomorrow)
 expect(tue.days.Thursday[0].date).toBe('2026-11-27')
 expect(time('2026-11-25',11).days.Thursday[0].closed).toBe(false)
 expect(time('2026-11-25',12).days.Thursday[0].closed).toBe(true)
 expect(time('2027-01-01',18).days.Thursday.map(r=>r.date)).toEqual(['2027-01-07','2027-01-14','2027-01-21','2027-01-28','2027-02-04'])
 expect(time('2028-01-01',18).days.Thursday).toHaveLength(0)
})
