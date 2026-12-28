import {test,expect} from 'bun:test'
import {contrast,systemColors,updateLabel} from '../src/appearance'

test('U10 · checking is reserved for an active check, including manual checks while paused',()=>{
 for(const paused of [true,false]){
  expect(updateLabel(true,paused,true,'')).toBe('Checking for updates…')
  expect(updateLabel(true,paused,false,'')).not.toContain('Checking')
  expect(updateLabel(true,paused,false,'Verified')).toBe('Verified')
 }
 expect(updateLabel(true,true,false,'')).toBe('Automatic checks paused')
 expect(updateLabel(false,true,false,'')).toContain('offline')
})

test('T2 · Breeze Light and arbitrary selections have readable text',()=>{
 expect(contrast('61,174,233','255,255,255')).toBeLessThan(4.5)
 for(const rgb of ['61,174,233','252,252,252','28,32,39',...Array.from({length:256},(_,n)=>[n,n,n].join(','))]){
  const section='\nBackgroundNormal='+rgb+'\nForegroundNormal=255,255,255\n'
  const p=systemColors('[Colors:Window]'+section+'[Colors:Selection]'+section)
  for(const key of ['fg','selected'])expect(contrast(rgb,p[key].slice(4,-1))).toBeGreaterThanOrEqual(4.5)
 }
 expect(systemColors('[Colors:Selection]\nBackgroundNormal=999,0,0')).toEqual({})
})

test('T2 · Plasma controls inherit the shell palette even when the application palette differs',async()=>{
 const qml=await Bun.file('plasma/contents/ui/main.qml').text()
 expect(qml).not.toContain('SystemPalette')
})
