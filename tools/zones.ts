// Join public street points to village polygons in memory. Only aggregated blocks leave this process.
const layer = 'https://services1.arcgis.com/AK12XGOfzttnFFY1/arcgis/rest/services/RefuseCollection/FeatureServer/0/query'
const points = 'https://services.arcgis.com/VJeP6MUQzbTKwSpv/arcgis/rest/services/AddressPoints_OpenData/FeatureServer/0/query'
async function read(url:string, args:Record<string,string>){
 const r=await fetch(url+'?'+new URLSearchParams({outSR:'4326',f:'json',...args}))
 if(!r.ok) throw Error(String(r.status))
 const data=await r.json() as any
 if(!data.features)throw Error('GIS schema changed')
 return data
}
function inside(x:number,y:number,ring:number[][]){
 let hit=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,b]=ring[i], [c,d]=ring[j]
  if((b>y)!=(d>y)&&x<(c-a)*(y-b)/(d-b)+a) hit=!hit
 }
 return hit
}
const {features:zones}=await read(layer,{where:'1=1',outFields:'sCollDay',f:'geojson'})
if(zones.length!==3||zones.some((z:any)=>z.geometry.type!=='Polygon'||z.geometry.coordinates.length!==1))throw Error('Review boundaries')
const streets=new Map<string,Map<string,Set<string>>>()
let total=0,missing=0
for(let offset=0;offset<50000;){
 const page=await read(points,{where:"MUNICIPALITY='Village of Greenville'",outFields:'ADDRESS_NUM,PREFIX,STREET_NAME,SUFFIX',orderByFields:'OBJECTID',resultRecordCount:'1000',resultOffset:String(offset)})
 for(const {attributes:a,geometry:g} of page.features){
  total++
  const street=[a.PREFIX,a.STREET_NAME,a.SUFFIX].filter(Boolean).join(' ').trim()
  const block=String(a.ADDRESS_NUM).match(/^([NW]?\d+)\d\d$/i)
  const matches=zones.filter((z:any)=>g&&inside(g.x,g.y,z.geometry.coordinates[0]))
  if(!street||!block){missing++;continue}
  const day=matches.length===1?matches[0].properties.sCollDay:'Unknown'
  if(day==='Unknown')missing++
  if(!streets.has(street))streets.set(street,new Map())
  const blocks=streets.get(street)!,key=block[1]+'00s '+(Number(a.ADDRESS_NUM.slice(-1))%2?'odd':'even')
  if(!blocks.has(key))blocks.set(key,new Set())
  blocks.get(key)!.add(day)
 }
 offset+=page.features.length
 if(!page.exceededTransferLimit)break
 if(!page.features.length||offset>=50000)throw Error('Incomplete GIS pagination')
}
const index:Record<string,Record<string,string>>={}
for(const [street,blocks] of [...streets].sort()){
 const all=new Set([...blocks.values()].flatMap(s=>[...s]))
 index[street]=all.size===1?{'All listed blocks':[...all][0]}:Object.fromEntries([...blocks].sort().map(([k,v])=>[k,v.size===1?[...v][0]:'Unknown']))
}
console.log({total,missing,streets:streets.size,split:Object.values(index).filter(v=>Object.keys(v).length>1).length})
if(total<3000||missing>total*.15)throw Error('Review coverage')
await Bun.write('src/streets.json',JSON.stringify(index,null,2)+'\n')
export {}
