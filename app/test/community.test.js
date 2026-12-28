import test from 'node:test'
import assert from 'node:assert/strict'
import {migrateCommunity,emptyCommunity,cleanLineup,deleteLineup,matchLineup,MAX_IMAGE,MAX_VIDEO,cleanMedia} from '../src/community.js'
import {validateData} from '../src/data.js'
import {inspectFile} from '../src/media.js'
const time='2026-01-01T00:00:00Z'
const media={id:'image1',type:'image/png',size:8,name:'demo.png'}
const lineup={id:'lineup1',title:'Smoke A',agent:'Omen',map:'Bind',side:'Attack',site:'A',ability:'Smoke',description:'Test',steps:'1. Aim',createdAt:time,updatedAt:time,tags:['test'],media:[media]}
test('Legacy notes move independently of ratings and migrate only once',()=>{
 const old={version:2,scores:{'Omen|Bind':2},history:[],notes:{'Omen|Bind':'Моя заметка'}}
 const d=migrateCommunity(validateData(old))
 assert.equal(d.community.notes[0].body,'Моя заметка');assert.equal(d.community.notes[0].agent,'Omen');assert.deepEqual(d.notes,{})
 assert.deepEqual(d.scores,old.scores);assert.deepEqual(migrateCommunity(d),d)
})
test('Personal lineup validation, filters, collection deletion',()=>{
 const l=cleanLineup(lineup)
 assert.equal(matchLineup(l,{q:'smoke',agent:'Omen',side:'Attack'}),true)
 assert.equal(matchLineup(l,{map:'Haven'}),false)
 assert.throws(()=>cleanLineup({...l,media:[]}))
 assert.throws(()=>cleanLineup({...l,media:[{...media,type:'text/html'}]}))
 const c={...emptyCommunity(),lineups:[l],collections:[{id:'collection',items:[l.id]}]}
 assert.deepEqual(deleteLineup(c,l.id).collections[0].items,[])
})
test('Reject disguised HTML upload', async()=>{
 await assert.rejects(inspectFile(new Blob(['<html>'],{type:'image/png'})))
})

test('image upload limit is 10 MB while video limit stays 30 MB',()=>{assert.equal(MAX_IMAGE,10*1024*1024);assert.equal(MAX_VIDEO,30*1024*1024);assert.doesNotThrow(()=>cleanMedia({id:'img-10mb',type:'image/jpeg',size:MAX_IMAGE,name:'large.jpg'}));assert.throws(()=>cleanMedia({id:'img-over',type:'image/jpeg',size:MAX_IMAGE+1,name:'too-large.jpg'}),/Некорректный медиафайл/)})
