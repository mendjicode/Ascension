import test from 'node:test'
import assert from 'node:assert/strict'
import {verifiedLink,normalizeMMR,fetchRank} from '../../supabase/functions/riot-rank/rank.mjs'
import {cleanProfile} from '../src/community.js'
const link={puuid:'123456789012345678901234567890',region:'eu',riotId:'Neon#EUW'}
const fixture={status:200,data:{account:{puuid:link.puuid,name:'Neon',tag:'EUW'},current:{tier:{id:18,name:'Diamond 1'},rr:38},peak:{tier:{name:'Ascendant 1'},season:{short:'e6a3'}}}}
test('Only trusted and opted-in Riot link is eligible',()=>{
 assert.equal(verifiedLink({ascension_riot:link}),null)
 assert.equal(verifiedLink({ascension_riot:{...link,verified:true}}),null)
 assert.deepEqual(verifiedLink({ascension_riot:{...link,verified:true,rankOptIn:true}}),link)
})
test('Rating response normalized, not confusable with arbitrary or changed Riot ID',()=>{
 const r=normalizeMMR(fixture,link,new Date('2026-12-27T00:00:00Z'))
 assert.equal(r.tier,'Diamond 1');assert.equal(r.rr,38);assert.equal(r.peak,'Ascendant 1');assert.equal(r.peakSeason,'e6a3')
 assert.throws(()=>normalizeMMR(fixture,{...link,puuid:'other'}))
 assert.throws(()=>normalizeMMR(fixture,{...link,riotId:'Other#EUW'}))
 assert.equal(normalizeMMR({...fixture,data:{...fixture.data,current:{tier:{name:'Unranked'},rr:0}}},link).rr,null)
})
test('Server uses verified PUUID and secret header, handles upstream errors',async()=>{
 const r=await fetchRank(link,'test-key',async(url,opts)=>{
  assert.equal(url,'https://api.henrikdev.xyz/valorant/v3/by-puuid/mmr/eu/pc/'+link.puuid)
  assert.equal(opts.headers.Authorization,'test-key');assert.ok(!url.includes('test-key'))
  return new Response(JSON.stringify(fixture))
 })
 assert.equal(r.rr,38)
 await assert.rejects(fetchRank(link,'key',async()=>new Response('',{status:429})),/перегружен/)
})
test('Rank visibility opt-in does not modify existing profile defaults',()=>{
 assert.equal(cleanProfile({riotId:link.riotId}).shareRank,undefined)
 assert.equal(cleanProfile({riotId:link.riotId,shareRank:true}).shareRank,true)
 assert.equal(cleanProfile({riotId:'',shareRank:true}).shareRank,undefined)
})
