import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
const migration=name=>readFile(new URL('../../supabase/migrations/'+name,import.meta.url),'utf8')
test('collections publish atomically, isolate owners and hide moderated lineups',async()=>{
 const db=new PGlite()
 const owner='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222'
 try{
 await db.exec(`create role anon; create role authenticated;
 create schema auth; create schema storage;
 create table auth.users(id uuid primary key,email text,raw_app_meta_data jsonb default '{}');
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
 create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text);
 alter table storage.objects enable row level security;
 insert into auth.users(id,email) values ('${owner}','a@example.test'),('${other}','b@example.test');`)
 await db.exec(await migration('202612270001_initial.sql'))
 // Apply the exact moderation section on which collection publishing depends.
 const mod=await migration('202612270006_moderation.sql')
 await db.exec(mod.slice(0,mod.indexOf('create or replace function public.ascension_profile(p_id uuid)'))+'\ncommit;')
 await db.exec(await migration('202612290001_workshop_author_restore.sql'))
 await db.exec(await migration('202612290002_workshop_collections.sql'))
 await db.exec(`insert into storage.objects(bucket_id,name) values ('ascension-media','${owner}/m-a'),('ascension-media','${owner}/m-b'); select set_config('request.jwt.claim.sub','${owner}',false);`)
 const item=id=>({id,title:'Lineup '+id,media:[{id:'m-'+id}],origin:null})
 const rpc=async(sql,args=[])=> (await db.query('select '+sql+' as result',args)).rows[0].result
 const publish=(id,ls)=>rpc('public.ascension_collection_publish($1,$2,$3::jsonb,$4)',[id,'Bind',JSON.stringify(ls),'Owner'])
 const first=await publish('collection',[item('a'),item('b')])
 assert.equal((await rpc('public.ascension_collection_feed()')).items[0].items.length,2)
 const detail=await rpc('public.ascension_collection_detail($1)',[first.publicId])
 assert.equal(detail.isOwner,true);assert.equal(detail.localId,'collection');assert.equal(detail.items.length,2)
 assert.equal((await publish('collection',[item('a'),item('b')])).publicId,first.publicId)
 await assert.rejects(publish('bad',[{...item('a'),title:'Changed'},item('missing')]),/Media missing/)
 assert.equal((await rpc('public.ascension_collection_detail($1)',[first.publicId])).items[0].title,'Lineup a')
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[other])
 assert.equal((await rpc('public.ascension_collection_detail($1)',[first.publicId])).isOwner,false)
 assert.equal((await rpc("public.ascension_collection_feed('',0,true)")).total,0)
 await assert.rejects(rpc('public.ascension_collection_unpublish($1)',[first.publicId]))
 await db.exec("update public.ascension_lineups set hidden=true where local_id='a'")
 assert.equal((await rpc('public.ascension_collection_detail($1)',[first.publicId])).items.length,1)
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner])
 await rpc('public.ascension_collection_unpublish($1)',[first.publicId])
 assert.equal((await rpc('public.ascension_collection_feed()')).total,0)
 assert.equal((await db.query('select count(*)::int as n from public.ascension_lineups')).rows[0].n,2)
 }finally{await db.close()}
})
