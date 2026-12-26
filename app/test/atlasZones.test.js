import test from 'node:test'
import assert from 'node:assert/strict'
import {buildZoneGrid,buildNearestZoneGrid,paintZoneGrid} from '../src/atlasZones.js'

test('color regions follow visible corridors and leave the void outside every block',()=>{
  const w=9,h=7
  const alpha=new Uint8Array(w*h)
  // Two corridors joined only at the bottom; no color may fill the void.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(x<3||x>5||y===h-1)alpha[y*w+x]=255
  }
  const blocks=[{key:'A',points:[{x:1/8,y:1/6}]},{key:'B',points:[{x:7/8,y:1/6}]}]
  const ids=buildZoneGrid(alpha,w,h,blocks)
  assert.equal(ids[1*w+1],0)
  assert.equal(ids[1*w+7],1)
  assert.equal(ids[2*w+4],-1)
  assert.equal(ids[4*w+2],0)
  assert.equal(ids[4*w+6],1)
  alpha.forEach((v,i)=>assert.equal(ids[i]===-1,v===0))
  const colors=[[255,40,70],[25,170,255]]
  const normal=paintZoneGrid(ids,alpha,w,h,colors)
  const hover=paintZoneGrid(ids,alpha,w,h,colors,0)
  assert.equal(normal[(2*w+4)*4+3],0)
  assert.ok(hover[(1*w+1)*4+3]>normal[(1*w+1)*4+3])
  assert.ok(hover[(1*w+7)*4+3]<normal[(1*w+7)*4+3])
})

test('isolated visible platforms have an owner and seed positions snap to map',()=>{
  const w=10,h=4,alpha=new Uint8Array(w*h)
  alpha[11]=255;alpha[12]=255;alpha[18]=255;alpha[29]=255
  const blocks=[{key:'A',points:[{x:1/9,y:1/3}]},{key:'B',points:[{x:8/9,y:1/3}]}]
  const ids=buildZoneGrid(alpha,w,h,blocks)
  assert.equal(ids[11],0);assert.equal(ids[18],1);assert.equal(ids[29],1)
  assert.equal(ids[13],-1)
})

test('nearest territory fallback stays colored without reading image pixels',()=>{
  const width=80,height=80,blocks=[
    {points:[{x:.22,y:.22},{x:.22,y:.78}]},
    {points:[{x:.78,y:.22},{x:.78,y:.78}]}
  ]
  const ids=buildNearestZoneGrid(width,height,blocks)
  assert.equal(ids[30*width+10],0)
  assert.equal(ids[30*width+70],1)
  const pixels=paintZoneGrid(ids,null,width,height,[[255,70,90],[60,180,255]])
  const alphas=new Set()
  for(let x=5;x<35;x++)alphas.add(pixels[(32*width+x)*4+3])
  assert.ok(alphas.size>=2,'the fallback contains alternating diagonal hatch and fill')
  assert.ok(pixels[(30*width+10)*4+3]>0)
  assert.ok(pixels[(30*width+70)*4+3]>0)
  assert.ok(pixels[(30*width+39)*4+3]>200,'territory boundary is clearly visible')
})
