import test from 'node:test'
import assert from 'node:assert/strict'
import {cleanProfile,emptyCommunity} from '../src/community.js'
import {cleanRiotId,cropRect,passwordIssue} from '../src/profileLogic.js'
test('New profile is public; existing explicit privacy stays private',()=>{
 assert.equal(emptyCommunity().profile.public,true)
 assert.equal(cleanProfile({}).public,true)
 assert.equal(cleanProfile({public:false}).public,false)
 assert.equal(cleanProfile({public:null}).public,false)
 assert.equal(cleanProfile({public:true,riotId:'  Neon#EUW  '}).riotId,'Neon#EUW')
})
test('Riot ID is manually entered, normalized and validated',()=>{
 assert.equal(cleanRiotId(''), '')
 assert.equal(cleanRiotId('Игрок#RU1'),'Игрок#RU1')
 for(const v of ['foo','a#EUW','Neon#A','Neon#abcdef','<script>#EUW','Neon#EUW#x'])assert.throws(()=>cleanRiotId(v))
})
test('Crop always stays inside source, center and zoom are exact',()=>{
 assert.deepEqual(cropRect(800,400),{sx:200,sy:0,size:400})
 assert.deepEqual(cropRect(400,800,2,1,-1),{sx:200,sy:0,size:200})
 for(const [w,h] of [[1200,400],[100,100],[400,1200]])for(const z of [1,2,4,10])for(const x of [-2,0,2])for(const y of [-2,0,2]){
 const r=cropRect(w,h,z,x,y);assert.ok(r.sx>=0&&r.sy>=0&&r.sx+r.size<=w&&r.sy+r.size<=h)
 }
})
test('Password form validates current, length, distinctness and confirmation',()=>{
 assert.equal(passwordIssue('old','new-long-pass','new-long-pass'),'')
 assert.ok(passwordIssue('','new-long-pass','new-long-pass'))
 assert.ok(passwordIssue('old','short','short'))
 assert.ok(passwordIssue('same-long','same-long','same-long'))
 assert.ok(passwordIssue('old','new-long-pass','mismatch'))
})
