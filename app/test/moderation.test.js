import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
const base=new URL('../../supabase/migrations/',import.meta.url)
const files=['202612270001_initial.sql','202612270002_profile_riot_id.sql','202612270003_riot_rank.sql','202612270004_public_profile_matrix.sql','202612270005_public_profile_links.sql','202612270006_moderation.sql']
test('moderation: trusted roles, ban enforcement, publication removal, email registration block',async()=>{
 const db=new PGlite(),a='11111111-1111-1111-1111-111111111111',b='22222222-2222-2222-2222-222222222222',c='33333333-3333-3333-3333-333333333333'
 try{
 await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; create schema storage;
 create table auth.users(id uuid primary key,email text unique,created_at timestamptz default now(),raw_app_meta_data jsonb default '{}');
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 create function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text,primary key(bucket_id,name));alter table storage.objects enable row level security;
 grant usage on schema auth,storage to authenticated,anon;grant select,insert on storage.objects to authenticated;
 insert into auth.users(id,email,raw_app_meta_data) values ('${a}','owner@example.test','{"ascension_role":"owner"}'),('${b}','player@example.test','{}'),('${c}','mod@example.test','{"ascension_role":"moderator"}');`)
 for(const name of files)await db.exec(await readFile(new URL(name,base),'utf8'))
 const role=async id=>{await db.exec('reset role; set role authenticated;');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id])}
 const rpc=async(name,args=[])=> (await db.query(`select public.${name}(${args.map((_,i)=>'$'+(i+1)).join(',')}) as r`,args)).rows[0].r
 await role(b);assert.deepEqual(await rpc('ascension_access'),{role:'player',banned:false});await assert.rejects(rpc('ascension_admin_list'));await assert.rejects(rpc('ascension_admin_ban',[a,true,'test']));
 const snap={data:{mains:['Omen','KAY/O','Cypher','Neon'],bench:['Clove','Sova'],community:{profile:{public:true,nickname:'Player'},collections:[]}},prefs:{}}
 await rpc('ascension_save_snapshot',[b,0,JSON.stringify(snap),JSON.stringify({bench:snap.data.bench}),JSON.stringify(snap.data.mains)]);await db.query('insert into storage.objects values($1,$2)',['ascension-media',b+'/file']);const lineup={id:'local',title:'Lineup',media:[{id:'file'}],origin:null};const pub=(await rpc('ascension_publish',[JSON.stringify(lineup),'Player'])).publicId;
 await role(c);await assert.rejects(rpc('ascension_admin_ban',[a,true,'test']));assert.equal((await rpc('ascension_admin_list')).users.length,3)
 await role(a);assert.equal((await rpc('ascension_access')).role,'owner');assert.equal((await rpc('ascension_profile',[b])).profile.role,'player');assert.deepEqual((await rpc('ascension_profile',[b])).stats.bench,['Clove','Sova']);assert.equal((await rpc('ascension_detail',[pub])).authorRole,'player');await rpc('ascension_admin_remove',[pub,'test']);await assert.rejects(rpc('ascension_detail',[pub]));await rpc('ascension_admin_ban',[b,true,'abuse']);
 await role(b);assert.equal((await rpc('ascension_access')).banned,true);assert.equal((await db.query('select user_id from public.ascension_snapshots')).rows.length,0);await assert.rejects(rpc('ascension_save_snapshot',[b,1,JSON.stringify(snap),'{}','[]']));await assert.rejects(rpc('ascension_publish',[JSON.stringify(lineup),'Player']));await assert.rejects(db.query('insert into storage.objects values($1,$2)',['ascension-media',b+'/new']));
 await db.exec('reset role');await assert.rejects(db.query('insert into auth.users(id,email) values(gen_random_uuid(),$1)',['PLAYER@example.test']));await assert.rejects(db.query('update auth.users set email=$1 where id=$2',['PLAYER@example.test',c]));
 await role(a);await rpc('ascension_admin_unban',[b]);await role(b);assert.equal((await rpc('ascension_access')).banned,false);await assert.rejects(rpc('ascension_publish',[JSON.stringify(lineup),'Player']));
 }finally{await db.close()}
})
