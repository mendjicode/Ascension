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
