import {test,expect} from 'bun:test'
import {PNG} from 'pngjs'
import {icon} from '../tools/icons'

test('U2 · one green cart for trash, blue companion only on recycling days',()=>{
 for(const size of [64,96,192,512]){
  function count(kind:string,hex:string){
   const {data}=PNG.sync.read(Buffer.from(icon(kind,size)))
   let pixels=0
   for(let p=0;p<data.length;p+=4)if(data.readUInt32BE(p)===parseInt(hex+'ff',16))pixels++
   return pixels
  }
  expect(count('trash','59dfa3')).toBeGreaterThan(0)
  expect(count('trash','72caff')).toBe(0)
  expect(count('both','59dfa3')).toBeGreaterThan(0)
  expect(count('both','72caff')).toBeGreaterThan(0)
  expect(count('unknown','59dfa3')).toBe(0)
 }
})
