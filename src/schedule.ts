import current from './2026.json'
export type Calendar=typeof current
import following from './2027.json'
export const base:Calendar[]=[current,following]
export const routes=['Wednesday','Thursday','Friday'] as const
export type Route=typeof routes[number]
export const add=(d:string,n:number)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10)
export function local(now=new Date()){
 const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Chicago',dateStyle:'short',timeStyle:'short',hourCycle:'h23'}).formatToParts(now)
 const get=(key:string)=>parts.find(p=>p.type===key)!.value
 return {date:[get('year'),get('month'),get('day')].join('-'),hour:Number(get('hour')),minute:Number(get('minute'))}
}
export function label(date:string){
 return new Date(date).toLocaleDateString('en-US',{timeZone:'UTC',weekday:'short',month:'short',day:'numeric'})
}
export function schedule(day:Route,now=local(),years=base){
 const route=routes.indexOf(day)+3
 const list=[]
 for(let offset=-1;offset<35;offset++){
  const normal=add(now.date,offset)
  if(new Date(normal).getUTCDay()!==route)continue
  const cal=years.find(c=>c.year===+normal.slice(0,4))
  if(!cal)continue
  const moved=cal.shifted.includes(normal)
  const date=add(normal,Number(moved))
  if(date<now.date)continue
  const recycling=cal.uncertain.includes(normal)?null:cal.recycling.includes(add(normal,3-route))
  const deadline=add(normal,-1)
  const closed=now.date>deadline||now.date===deadline&&now.hour>=12
  const carts=recycling===null?'Trash · confirm recycling':recycling?'Trash + recycling':'Trash only'
  list.push({normal,date,moved,carts,recycling,deadline,closed})
 }
 return list
}
export function describe(item:ReturnType<typeof schedule>[number],today:string){
 return (item.date===today?'Today · ':item.date===add(today,1)?'Tomorrow · ':'')+label(item.date)+(item.moved?' · holiday shift':'')
}
