import {Resvg} from '@resvg/resvg-js'

// The little neighborhood is decorative. Tiny tray icons keep just the cart silhouettes.
function cart(x:number,angle:number,blue:boolean,small:boolean){
 const coat=blue?'#72caff':'#59dfa3'
 const lid=blue?'#448bea':'#22b888'
 return `<g transform="translate(${x} 0) rotate(${angle} 16 36)" stroke="#153450" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
 <path fill="#153450" d="M7 48h5v6H7zm14 0h5v6h-5z"/>
 <path fill="${coat}" d="M3 23h26l-3 27H6Z"/>
 <path fill="none" d="M10 19v-4h12v4"/>
 <rect x="1" y="18" width="30" height="6" rx="2" fill="${lid}"/>
 <path stroke="white" opacity=".6" d="M7 27l1 9"/>
 ${small?'':`<path d="M11 32v2m10-2v2m-8 4q3 4 6 0" fill="none"/><path stroke="#ff957c" d="M9 36h2m10 0h2"/>`}
 </g>`
}
export function icon(kind:string,size:number){
 const small=size<=96
 const scene=small?'<rect width="64" height="64" rx="16" fill="#fff3cf"/>':`
 <rect width="64" height="64" fill="#a6e4ff"/>
 <circle cx="48" cy="13" r="8" fill="#ffce4b"/>
 <path d="M3 15q1-5 6-5a6 6 0 0 1 12 1q6-1 7 4Z" fill="white"/>
 <path d="M0 36Q24 22 64 35V64H0" fill="#98ce88"/>
 <path d="M0 43Q40 50 64 32V64H0" fill="#5ab68f"/>
 <path d="M48 29l7-7 7 7v11H48" fill="#fff2ca"/><path d="M46 30l9-9 9 9" fill="none" stroke="#e86c4c" stroke-width="3"/>
 <path d="M54 40v-7h4v7" fill="#35688a"/>
 <path d="M0 51Q32 45 64 49V64H0" fill="#ffdc97"/>
 <ellipse cx="32" cy="54" rx="25" ry="2.5" fill="#d9a571"/>`
 const art=kind==='both'?cart(1,-5,false,small)+cart(31,5,true,small):kind==='trash'?cart(16,-6,false,small):
 '<circle cx="32" cy="34" r="21" fill="#fff4d2" stroke="#153450" stroke-width="2"/><path d="M24 28c1-11 19-10 16 1-1 5-8 4-8 10m0 6v.5" fill="none" stroke="#153450" stroke-linecap="round" stroke-width="5"/>'
 return new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64"><clipPath id="tile"><rect width="64" height="64" rx="16"/></clipPath><g clip-path="url(#tile)">${scene}${art}</g></svg>`).render().asPng()
}
