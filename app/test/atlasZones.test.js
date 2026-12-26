import test from 'node:test'
import assert from 'node:assert/strict'
import {buildZoneGrid,paintZoneGrid} from '../src/atlasZones.js'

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
