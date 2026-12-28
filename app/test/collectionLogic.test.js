import test from 'node:test'
import assert from 'node:assert/strict'
import {collectPublication} from '../src/collectionLogic.js'
import {emptyCommunity,cleanCommunity} from '../src/community.js'
const time='2026-12-29T00:00:00Z'
const lineup=(id)=>({id,publicId:'post-'+id,title:'Lineup '+id,agent:'Omen',map:'Bind',side:'Attack',site:'A',ability:'Smoke',description:'Smoke',steps:'Throw',difficulty:'Легко',createdAt:time,updatedAt:time,tags:[],media:[{id:'m-'+id,type:'image/png',size:10,name:'image.png'}],author:'Author'})
const publication={publicId:'public-collection',localId:'original-collection',title:'Bind',author:'Author',isOwner:true,items:[lineup('a'),lineup('b')]}
function opts(){let n=0;return {newId:()=> 'new-'+(++n),stamp:()=>time,loadMedia:async(l,m,original)=>({...m,id:original?m.id:'copy-'+m.id})}}
test('collection import is grouped, attributed and deduplicated',async()=>{
 const options=opts(),first=await collectPublication(emptyCommunity(),publication,options)
 const second=await collectPublication(first,publication,options)
 assert.equal(second.lineups.length,2);assert.equal(second.collections.length,1)
 assert.equal(second.collections[0].items.length,2);assert.equal(cleanCommunity(second).collections[0].origin.id,publication.publicId)
 assert.deepEqual(first.lineups,second.lineups)
})
test('restoring original keeps local IDs and rejects nonowners',async()=>{
 const c=await collectPublication(emptyCommunity(),publication,{...opts(),original:true})
 assert.deepEqual(c.collections[0].items,['a','b']);assert.equal(c.collections[0].id,publication.localId)
 assert.equal(c.lineups[0].origin,null);assert.equal(c.lineups[0].media[0].id,'m-b')
 await assert.rejects(collectPublication(emptyCommunity(),{...publication,isOwner:false},{...opts(),original:true}),/Только автор/)
})
test('a failed media download leaves original community unchanged',async()=>{
 const c=emptyCommunity()
 await assert.rejects(collectPublication(c,publication,{...opts(),loadMedia:async()=>{throw Error('offline')}}),/offline/)
 assert.equal(c.lineups.length,0);assert.equal(c.collections.length,0)
})
