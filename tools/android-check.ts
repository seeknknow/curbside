import {base,add,schedule,routes} from '../src/schedule'
for(const year of base)
for(const dates of [year.shifted,year.recycling,year.uncertain]) console.log(dates.join(','))
for(let date='2026-01-01';date<='2028-01-01';date=add(date,1)){
  for(const day of routes){
    const rows=schedule(day,{date,hour:10,minute:0})
    console.log([day,date,rows.map(r=>[r.normal,r.date,r.recycling ?? 'null',r.deadline].join(':')).join(',')].join('|'))
  }
}
