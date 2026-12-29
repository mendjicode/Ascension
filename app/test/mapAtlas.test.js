import test from 'node:test'
import assert from 'node:assert/strict'
import {calloutPoint,prepareAtlas,loadAtlas} from '../src/mapAtlas.js'
import {mapId} from '../src/mapArt.js'
const image='https://media.valorant-api.com/maps/'+mapId('Ascent')+'/displayicon.png'
const row={uuid:mapId('Ascent'),displayName:'Асцент',displayIcon:image,xMultiplier:0.00007,yMultiplier:-0.00007,xScalarToAdd:.813895,yScalarToAdd:.573242,callouts:[
 {regionName:'Дерево',superRegionName:'A',superRegion:'ECalloutSuperRegion::A',location:{x:3980.9062,y:-5938.758}},
 {regionName:'Неизвестно',location:{x:Infinity,y:0}},
]}
test('minimap uses correct axes, rejects invalid coordinates and preserves localized labels',()=>{
 const p=calloutPoint(row,row.callouts[0].location)
 assert.ok(Math.abs(p.x-.39818194)<1e-8)
 assert.ok(Math.abs(p.y-.294578566)<1e-8)
 assert.equal(calloutPoint(row,{x:1e9,y:0}),null)
 const maps=prepareAtlas([row])
 assert.equal(maps.Ascent.image,image)
 assert.equal(maps.Ascent.positions.length,1)
 assert.equal(maps.Ascent.positions[0].text,'A Дерево')
 assert.equal(maps.Ascent.positions[0].type,'A')
 assert.deepEqual(prepareAtlas([{...row,displayIcon:'https://invalid.example/map.png'}]),{})
})
test('map requests allow supported languages and can retry a failure',async()=>{
 await assert.rejects(loadAtlas('bad-language',()=>{}))
 await assert.rejects(loadAtlas('ru-RU',async()=>({ok:false})))
 const atlas=await loadAtlas('ru-RU',async()=>({ok:true,json:async()=>({data:[row]})}))
 assert.equal(atlas.Ascent.positions.length,1)
})

test('map blocks partition all callouts and center zoom on the selected region',async()=>{
 const {buildMapBlocks,blockZoom}=await import('../src/mapAtlas.js')
 const points=[
  {id:0,type:'A',region:'Site',text:'A Site',x:.3,y:.1},
  {id:1,type:'A',region:'Bridge',text:'A Bridge',x:.6,y:.2},
  {id:2,type:'B',region:'Main',text:'B Main',x:.4,y:.8},
  {id:3,type:'DefenderSide',region:'Spawn',text:'Defender Side Spawn',x:.02,y:.4},
 ]
 const blocks=buildMapBlocks(points)
 assert.deepEqual(blocks.map(b=>b.label),['A Site','B Site','CT Spawn'])
 assert.deepEqual(blocks.flatMap(b=>b.points),points)
 assert.equal(blocks[0].anchor,points[0])
 assert.deepEqual(blocks[0].points.map(p=>p.text),['A Site','A Bridge'])
 assert.ok(Math.abs(blocks[0].center.x-.45)<1e-8)
 assert.ok(blockZoom(blocks[0],320,320,320)>1)
 assert.equal(blockZoom(blocks[2],320,320,320),3.2)
 assert.deepEqual(buildMapBlocks(),[])
})

test('community labels are independent and detailed crop fits every point without scrolling',async()=>{
 const {localizeCallouts}=await import('../src/communityCallouts.js')
 const {buildMapBlocks,fitBlockFrame,layoutBlockLabels}=await import('../src/mapAtlas.js')
 const points=Array.from({length:10},(_,i)=>({id:i,type:'A',region:i?'Main':'Site',text:i?'A Main':'A Site',x:.3+i*.03,y:.1+i*.014}))
 const en=localizeCallouts('Abyss',points,'en-US'),ru=localizeCallouts('Abyss',points,'ru-RU')
 assert.ok(en.some(p=>p.text==='A Backsite'))
 assert.ok(ru.some(p=>p.text==='Дефолт'))
 assert.ok(ru.some(p=>p.text==='Плент А'))
 assert.ok(ru.some(p=>p.text==='Бэксайт'))
 assert.equal(en.length,ru.length)
 const block=buildMapBlocks(en).find(b=>b.key==='A')
 for(const [w,h] of [[320,385],[700,600]]){
  const f=fitBlockFrame(block,w,h)
  assert.ok(f.cropW<=w&&f.cropH<=h)
  const ls=layoutBlockLabels(block.points,f,w,h)
  assert.equal(ls.length,block.points.length)
  for(const l of ls){assert.ok(l.ax>=0&&l.ax<=w&&l.ay>=0&&l.ay<=h);assert.ok(l.x>=0&&l.y>=0&&l.x+l.w<=w&&l.y+l.h<=h)}
 }
})

test('localized callout boxes use actual measured text width and stay within the viewport',async()=>{
 const {fitBlockFrame,layoutBlockLabels}=await import('../src/mapAtlas.js')
 const names=['Ящик','Платформа','Дефолт','Край плента','Верх плента','Мост A']
 const points=names.map((text,i)=>({text,x:.3+i*.06,y:.2+i*.05}))
 for(const [w,h] of [[320,385],[700,600]]){
  const frame=fitBlockFrame(null,w,h)
  const labels=layoutBlockLabels(points,frame,w,h,(text,font)=>text.length*font*.82)
  for(const l of labels){
   assert.ok(l.w>=Math.ceil(l.p.text.length*l.font*.82)+12)
   assert.ok(l.x>=4&&l.x+l.w<=w-4)
  }
  const fallback=layoutBlockLabels(points,frame,w,h)
  for(const l of fallback)assert.ok(l.w>=Math.ceil(l.p.text.length*l.font*.82)+12)
 }
})
