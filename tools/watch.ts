// Run daily with a scheduler that reports nonzero exit codes.
import {base} from '../src/schedule'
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
console.log('No change to published dates')
export {}
