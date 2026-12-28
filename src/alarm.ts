export function due(enabled:boolean,minute:number,at:number,tomorrow:string,target:string|undefined,last:string|undefined){
 return enabled && Number.isInteger(at) && at>=0 && at<1440 && minute>=at && minute<1440 && target===tomorrow && last!==target
}
export function clockTime(n:number){
 return (Math.floor(n/60)%12||12)+':'+String(n%60).padStart(2,'0')+(n>=720?' PM':' AM')
}
export const tones={silent:'No sound',chime:'Soft chime',rise:'Sunrise',bell:'Twin bell',custom:'Audio file…'}
