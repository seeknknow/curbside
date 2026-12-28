// Run daily with a scheduler that reports nonzero exit codes.
import {readSigned,host} from '../src/updates'
const raw=await Bun.file('calendar/feed.json').text()
const base=readSigned(raw,await Bun.file('release.pub').text(),1).calendars
const page='https://www.greenvillewi.gov/department/garbage_and_recycling.php'
const response=await fetch(page,{redirect:'error',signal:AbortSignal.timeout(30000)})
if(!response.ok)throw Error('Calendar page unavailable')
const html=await response.text()
const links=[...html.matchAll(/href\s*=\s*"([^"]+\.pdf[^"]*)"[^>]*>\s*(20\d\d) Curbside Pick-Up and Holiday Schedule/gi)]
if(!links.length)throw Error('Village calendar links changed')
if(!/every Thursday/i.test(html)||!html.includes('12:00 P.M. Wednesday'))throw Error('Review bulk rules')
const run=Bun.spawnSync([process.execPath,'tools/calendar.ts'],{stdout:'inherit',stderr:'inherit',timeout:120000})
if(run.exitCode!==0)throw Error('Calendar extraction needs review')
for(const [,,year] of links){
 const candidate=await Bun.file('scratch/'+year+'.candidate.json').json()
 if(!base.some(c=>c.year===+year&&c.hash===candidate.hash))throw Error('Review new calendar for '+year+' and sign a new revision')
}
if(!links.some(([,,yr])=>+yr>=new Date().getFullYear()))throw Error('No current calendar')
const live=await fetch(host+'feed.json',{redirect:'error',signal:AbortSignal.timeout(30000)})
if(!live.ok||await live.text()!==raw)throw Error('Check live calendar mirror')
console.log('No change to published dates')
export {}
