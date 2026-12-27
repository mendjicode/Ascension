import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
const migration=await readFile(new URL('../../supabase/migrations/202612270001_initial.sql',import.meta.url),'utf8')
const profileMigration=await readFile(new URL('../../supabase/migrations/202612270002_profile_riot_id.sql',import.meta.url),'utf8')
const rankMigration=await readFile(new URL('../../supabase/migrations/202612270003_riot_rank.sql',import.meta.url),'utf8')
test('Postgres migration: private data, revision conflicts, publication, storage visibility and moderation',async()=>{
 const db=new PGlite()
 try{
 await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; create schema storage;
 create table auth.users(id uuid primary key,created_at timestamptz default now(),raw_app_meta_data jsonb default '{}');
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text,primary key(bucket_id,name));
 alter table storage.objects enable row level security;
 grant usage on schema auth,storage to authenticated,anon;
 grant select,insert on storage.objects to authenticated;
 insert into auth.users(id) values ('11111111-1111-1111-1111-111111111111'),('22222222-2222-2222-2222-222222222222');`)
 await db.exec(migration)
 await db.exec(profileMigration)
 await db.exec(rankMigration)
 const a='11111111-1111-1111-1111-111111111111',b='22222222-2222-2222-2222-222222222222'
 const role=async(id)=>{await db.exec('reset role; set role authenticated;');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id])}
 const snap={data:{community:{profile:{public:false,nickname:'A',riotId:'Neon#EUW'},notes:[{body:'secret'}],collections:[]}},prefs:{}}
 const save=async(rev,s)=>db.query('select public.ascension_save_snapshot(auth.uid(),$1,$2,$3,$4) as result',[rev,JSON.stringify(s),'{}','[]'])
 await role(a);assert.equal((await save(0,snap)).rows[0].result.revision,1)
 await assert.rejects(save(0,snap),e=>e.code==='40001')
 await db.query('insert into storage.objects values($1,$2)',['ascension-media',a+'/file'])
 const l={id:'local',title:'Lineup',media:[{id:'file'}],origin:null,agent:'Omen',map:'Abyss'}
 const pub=(await db.query('select public.ascension_publish($1,$2) as result',[JSON.stringify(l),'A'])).rows[0].result.publicId
 await role(b)
 assert.equal((await db.query('select user_id from public.ascension_snapshots')).rows.length,0)
 await assert.rejects(db.query('select * from public.ascension_lineups'))
 assert.equal((await db.query('select public.ascension_feed($1) as result',['{}'])).rows[0].result.total,1)
 assert.equal((await db.query('select public.ascension_like($1) as result',[pub])).rows[0].result.liked,true)
 assert.equal((await db.query('select public.ascension_like($1) as result',[pub])).rows[0].result.liked,false)
 await assert.rejects(db.query('select public.ascension_profile($1)',[a]))
 await assert.rejects(db.query('select public.ascension_hide($1)',[pub]))
 assert.equal((await db.query('select name from storage.objects')).rows.length,1)
 await role(a);snap.data.community.profile.public=true;await save(1,snap)
 await db.query('select public.ascension_unpublish($1)',[pub])
 await role(b)
 assert.equal((await db.query('select name from storage.objects')).rows.length,0)
 const profile=(await db.query('select public.ascension_profile($1) as result',[a])).rows[0].result
 assert.equal(profile.profile.nickname,'A');assert.equal(profile.profile.riotId,'Neon#EUW');assert.ok(!JSON.stringify(profile).includes('secret'))
 await db.exec('reset role')
 const meta={ascension_riot:{verified:true,rankOptIn:true,region:'eu',riotId:'Neon#EUW',puuid:'123456789012345678901234567890'}}
 await db.query('update auth.users set raw_app_meta_data=$1 where id=$2',[JSON.stringify(meta),a])
 await db.exec('set role service_role')
 const claim=(await db.query('select public.ascension_rank_claim($1,$2,$3) as r',[a,'Neon#EUW','eu'])).rows[0].r
 assert.equal(claim.allowed,true)
 const rank={riotId:'Neon#EUW',region:'eu',tier:'Gold 2',rr:38}
 await db.query('select public.ascension_rank_store($1,$2,$3,$4,$5)',[a,'Neon#EUW','eu',JSON.stringify(rank),claim.claim])
 assert.equal((await db.query('select public.ascension_rank_claim($1,$2,$3) as r',[a,'Neon#EUW','eu'])).rows[0].r.allowed,false)
 await role(b);assert.equal((await db.query('select public.ascension_rank_get($1) as r',[a])).rows[0].r,null)
 await assert.rejects(db.query('select * from public.ascension_riot_ranks'))
 await assert.rejects(db.query('select public.ascension_rank_claim($1,$2,$3)',[a,'Neon#EUW','eu']))
 await role(a);assert.deepEqual((await db.query('select public.ascension_rank_get($1) as r',[a])).rows[0].r,rank)
 assert.equal((await db.query('select public.ascension_rank_get($1,true) as r',[a])).rows[0].r,null)
 snap.data.community.profile.shareRank=true;await save(2,snap)
 await role(b);assert.deepEqual((await db.query('select public.ascension_rank_get($1) as r',[a])).rows[0].r,rank)
 await role(a);snap.data.community.profile.public=false;await save(3,snap)
 await role(b);assert.equal((await db.query('select public.ascension_rank_get($1) as r',[a])).rows[0].r,null)
 await role(a);snap.data.community.profile.riotId='Other#EUW';await save(4,snap)
 assert.equal((await db.query('select public.ascension_rank_get($1) as r',[a])).rows[0].r,null)
 await db.exec('reset role; set role anon;')
 await assert.rejects(db.query('select public.ascension_feed($1)',['{}']))
 }finally{await db.close()}
})
