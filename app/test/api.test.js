import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import worker from '../worker/index.js'
import {migrateCommunity,emptyCommunity} from '../src/community.js'
const origin='https://test.example'
const now='2026-01-01T00:00:00Z'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync(new URL('../migrations/0001.sql',import.meta.url),'utf8'))
function stmt(sql,args=[]){return {bind:(...args)=>stmt(sql,args),first:async()=>db.prepare(sql).get(...args)||null,all:async()=>({results:db.prepare(sql).all(...args)}),run:async()=>({meta:{changes:Number(db.prepare(sql).run(...args).changes)}})}}
const media=new Map()
const env={APP_ORIGIN:origin,GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',ADMIN_USER_IDS:'admin',DB:{prepare:sql=>stmt(sql),batch:async(list)=>{db.exec('BEGIN');try{let result=[];for(const s of list)result.push(await s.run());db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}}},MEDIA:{put:async(k,b)=>media.set(k,b),get:async(k,o)=>{let b=media.get(k);if(!b)return null;if(o?.range)b=b.slice(o.range.offset,o.range.offset+o.range.length);return {body:b}}}}
const tokens={}
for(const id of ['alice','bob','admin']){
 db.prepare('INSERT INTO users VALUES(?,?,?,?)').run(id,'sub-'+id,id,now)
 const token=Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url')
 tokens[id]=token
 const hash=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))).toString('base64url')
 db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash,id,Date.now()+3600000)
}
async function req(path,{id,method='GET',data,bytes,headers={}}={}){
 const h={...(id?{Cookie:'__Host-ascension_session='+tokens[id]}:{}),...(method!=='GET'?{Origin:origin}:{}),...(data?{'Content-Type':'application/json'}:{}),...headers}
 return worker.fetch(new Request(origin+'/api/'+path,{method,headers:h,body:bytes|| (data?JSON.stringify(data):undefined)}),env)
}
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRygAAAAASUVORK5CYII=','base64')
const m={id:'pic',type:'image/png',size:png.length,name:'pic.png'}
const l={id:'lineup',title:'Smoke Bind',agent:'Omen',map:'Bind',side:'Attack',site:'A Main',ability:'Smoke',description:'Description',steps:'Step one',difficulty:'Средне',tags:['test'],createdAt:now,updatedAt:now,media:[m]}
const privateData=migrateCommunity({version:2,scores:{'Omen|Bind':2},notes:{'Omen|Bind':'PRIVATE'},history:[]})
privateData.community.profile.public=false
const prefs={quality:1,quiet:false,monitor:false}
test('authorization, local/cloud revision conflict, media ownership, workshop and private profiles',async()=>{
 assert.equal((await req('snapshot')).status,401)
 assert.equal((await req('session',{id:'alice'})).status,200)
 assert.equal((await req('snapshot',{id:'alice',method:'PUT',data:{revision:0,snapshot:{data:privateData,prefs}}})).status,200)
 assert.equal((await req('snapshot',{id:'alice',method:'PUT',data:{revision:0,snapshot:{data:privateData,prefs}}})).status,409)
 assert.equal((await req('profiles/alice')).status,404)
 assert.equal((await req('workshop',{id:'alice',method:'POST',data:{lineup:l,author:'alice'}})).status,400)
 assert.equal((await req('media/pic',{id:'alice',method:'PUT',bytes:png,headers:{'Content-Type':'image/png','X-Media-Name':'pic.png'}})).status,200)
 assert.equal((await req('media/pic',{id:'bob'})).status,404)
 assert.equal((await req('media/pic',{id:'alice',headers:{Range:'bytes=0-7'}})).status,206)
 const pub=await req('workshop',{id:'alice',method:'POST',data:{lineup:l,author:'alice'}});assert.equal(pub.status,200)
 const {publicId}=await pub.json()
 const search=await (await req('workshop?agent=Omen&q=smoke')).json();assert.equal(search.total,1);assert.equal(search.items[0].authorId,null)
 assert.equal((await req('workshop/'+publicId,{id:'bob',method:'DELETE'})).status,403)
 assert.equal((await req('workshop/'+publicId+'/media/pic')).status,200)
 assert.equal((await req('workshop/'+publicId+'/like',{id:'bob',method:'POST',data:{}})).status,200)
 assert.equal((await (await req('workshop/'+publicId)).json()).likes,1)
 assert.equal((await req('workshop/'+publicId+'/report',{id:'bob',method:'POST',data:{reason:'spam'}})).status,200)
 const publicData={...privateData,community:{...privateData.community,profile:{...privateData.community.profile,public:true,nickname:'Alice'}}}
 assert.equal((await req('snapshot',{id:'alice',method:'PUT',data:{revision:1,snapshot:{data:publicData,prefs}}})).status,200)
 const profile=await (await req('profiles/alice')).text();assert.ok(!profile.includes('PRIVATE'));assert.ok(profile.includes('Alice'))
 assert.equal((await req('admin/reports',{id:'bob'})).status,403)
 assert.equal((await req('admin/lineups/'+publicId+'/hide',{id:'admin',method:'POST',data:{}})).status,200)
 assert.equal((await req('workshop/'+publicId+'/media/pic')).status,404)
 assert.equal((await req('workshop/'+publicId)).status,404)
 assert.equal((await req('snapshot',{id:'alice',method:'PUT',data:{revision:2,snapshot:{data:privateData,prefs}}})).status,200)
 assert.equal((await req('profiles/alice')).status,404)
 assert.equal((await req('auth/logout',{id:'alice',method:'POST',data:{}})).status,200)
 assert.equal((await req('snapshot',{id:'alice'})).status,401)
})
