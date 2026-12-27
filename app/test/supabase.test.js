import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
const migration=await readFile(new URL('../../supabase/migrations/202612270001_initial.sql',import.meta.url),'utf8')
const profileMigration=await readFile(new URL('../../supabase/migrations/202612270002_profile_riot_id.sql',import.meta.url),'utf8')
test('Postgres migration: private data, revision conflicts, publication, storage visibility and moderation',async()=>{
 const db=new PGlite()
 try{
 await db.exec(`create role anon; create role authenticated; create schema auth; create schema storage;
 create table auth.users(id uuid primary key,created_at timestamptz default now());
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
 await db.exec('reset role; set role anon;')
 await assert.rejects(db.query('select public.ascension_feed($1)',['{}']))
 }finally{await db.close()}
})
