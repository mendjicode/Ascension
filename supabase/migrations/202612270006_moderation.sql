begin;
-- Roles are trusted Auth app_metadata, never profile/user_metadata or email matching.
create table public.ascension_bans (
 user_id uuid primary key references auth.users(id) on delete cascade,
 reason text not null, created_at timestamptz not null default now()
);
create table public.ascension_email_bans (
 email text primary key, user_id uuid references auth.users(id) on delete set null,
 reason text not null, created_at timestamptz not null default now()
);
create table public.ascension_moderation_log (
 id bigint generated always as identity primary key, actor uuid not null,
 action text not null, target text not null, reason text not null, created_at timestamptz not null default now()
);
alter table public.ascension_bans enable row level security;
alter table public.ascension_email_bans enable row level security;
alter table public.ascension_moderation_log enable row level security;
revoke all on public.ascension_bans,public.ascension_email_bans,public.ascension_moderation_log from public,anon,authenticated;
create function public.ascension_role(p_id uuid) returns text language sql stable security definer set search_path='' as $$
 select coalesce((select case when raw_app_meta_data->>'ascension_role'='owner' then 'owner'
 when raw_app_meta_data->>'ascension_role'='moderator' or raw_app_meta_data->'ascension_admin'='true'::jsonb then 'moderator'
 when raw_app_meta_data->>'ascension_role'='subscriber' then 'subscriber' else 'player' end from auth.users where id=p_id),'player')
$$;
create function public.ascension_active(p_id uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.users u where u.id=p_id
 and not exists(select 1 from public.ascension_bans b where b.user_id=u.id)
 and not exists(select 1 from public.ascension_email_bans b where b.email=lower(trim(u.email))))
$$;
create function public.ascension_current_active() returns boolean language sql stable security definer set search_path='' as $$ select public.ascension_active(auth.uid()) $$;
create function public.ascension_access() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('role',public.ascension_role(auth.uid()),'banned',not public.ascension_active(auth.uid()))
$$;
create function public.ascension_assert_staff() returns void language plpgsql stable security definer set search_path='' as $$
begin
 if not public.ascension_current_active() or public.ascension_role(auth.uid()) not in ('owner','moderator') then raise insufficient_privilege; end if;
end $$;
-- Reject blocked emails at the Auth database boundary, including direct signup and email changes.
create function public.ascension_check_email_ban() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from public.ascension_email_bans where email=lower(trim(new.email))) then raise exception 'Email blocked by Ascension' using errcode='42501'; end if;
 return new;
end $$;
create trigger ascension_block_email before insert or update of email on auth.users for each row execute function public.ascension_check_email_ban();
-- Restrictive policies apply even to pre-existing sessions and direct storage requests.
create policy ascension_active_snapshot on public.ascension_snapshots as restrictive for select to authenticated using(public.ascension_current_active());
create policy ascension_active_media on storage.objects as restrictive for all to authenticated using(bucket_id<>'ascension-media' or public.ascension_current_active()) with check(bucket_id<>'ascension-media' or public.ascension_current_active());
create or replace function public.ascension_can_read_media(p_name text) returns boolean language sql stable security definer set search_path='' as $$
 select public.ascension_current_active() and (
 split_part(p_name,'/',1)=auth.uid()::text
 or exists(select 1 from public.ascension_lineups l where not l.hidden and public.ascension_active(l.owner_id) and l.owner_id::text=split_part(p_name,'/',1) and exists(select 1 from jsonb_array_elements(l.payload->'media') m where m->>'id'=split_part(p_name,'/',2)))
 or exists(select 1 from public.ascension_snapshots s where public.ascension_active(s.user_id) and s.user_id::text=split_part(p_name,'/',1) and s.snapshot#>'{data,community,profile,public}'='true'::jsonb and s.snapshot#>>'{data,community,profile,avatar,id}'=split_part(p_name,'/',2))
 ) and p_name ~ '^[0-9a-f-]{36}/[a-zA-Z0-9_-]{1,120}$'
$$;
create or replace function public.ascension_save_snapshot(p_user uuid,p_revision bigint,p_snapshot jsonb,p_stats jsonb,p_mains jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare n bigint; u uuid:=auth.uid();
begin
 if not public.ascension_current_active() or p_user is distinct from u then raise insufficient_privilege; end if;
 if p_revision is null or p_revision<0 or jsonb_typeof(p_snapshot->'data') is distinct from 'object' or jsonb_typeof(p_snapshot->'prefs') is distinct from 'object' or octet_length(p_snapshot::text)>4000000 then raise exception 'Invalid snapshot' using errcode='22023'; end if;
 if p_revision=0 then
 insert into public.ascension_snapshots(user_id,revision,snapshot,stats,mains) values(u,1,p_snapshot,p_stats,p_mains) on conflict do nothing returning revision into n;
 else
 update public.ascension_snapshots set revision=revision+1,snapshot=p_snapshot,stats=p_stats,mains=p_mains,updated_at=now() where user_id=u and revision=p_revision returning revision into n;
 end if;
 if n is null then raise exception 'Облачная копия изменилась' using errcode='40001'; end if;
 return jsonb_build_object('revision',n);
end $$;
create or replace function public.ascension_row(l public.ascension_lineups) returns jsonb language sql stable security definer set search_path='' as $$
 select l.payload || jsonb_build_object('publicId',l.id,'author',l.author,'authorRole',public.ascension_role(l.owner_id),'authorId',case when s.snapshot#>'{data,community,profile,public}'='true'::jsonb then l.owner_id else null end,'profilePublic',coalesce(s.snapshot#>'{data,community,profile,public}'='true'::jsonb,false),'likes',(select count(*) from public.ascension_likes k where k.lineup_id=l.id),'publishedAt',l.published_at)
 from (select 1) x left join public.ascension_snapshots s on s.user_id=l.owner_id
$$;
create or replace function public.ascension_publish(p_lineup jsonb,p_author text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); lid uuid; m jsonb;
begin
 if not public.ascension_current_active() then raise insufficient_privilege; end if;
 if jsonb_typeof(p_lineup) is distinct from 'object' or octet_length(p_lineup::text)>40000 or coalesce(p_lineup->>'id','') !~ '^[a-zA-Z0-9_-]{1,120}$' or coalesce(length(trim(p_author)),0) not between 1 and 60 or coalesce(length(trim(p_lineup->>'title')),0) not between 1 and 100 or coalesce(p_lineup->'origin','null'::jsonb)<>'null'::jsonb or jsonb_typeof(p_lineup->'media') is distinct from 'array' then raise exception 'Invalid lineup'; end if;
 if jsonb_array_length(p_lineup->'media') not between 1 and 5 then raise exception 'Invalid media'; end if;
 for m in select * from jsonb_array_elements(p_lineup->'media') loop
 if coalesce(m->>'id','') !~ '^[a-zA-Z0-9_-]{1,120}$' or not exists(select 1 from storage.objects o where o.bucket_id='ascension-media' and o.name=u::text||'/'||(m->>'id')) then raise exception 'Media missing'; end if;
 end loop;
 perform pg_advisory_xact_lock(hashtext(u::text));
 if (select count(*) from public.ascension_lineups where owner_id=u)>=500 and not exists(select 1 from public.ascension_lineups where owner_id=u and local_id=p_lineup->>'id') then raise exception 'Лимит публикаций'; end if;
 -- Rebuild a public payload from an explicit allowlist, never expose arbitrary private keys.
 insert into public.ascension_lineups(owner_id,local_id,payload,author)
 values(u,p_lineup->>'id',(select jsonb_object_agg(k,v) from jsonb_each(p_lineup) as e(k,v) where k=any(array['id','title','tags','createdAt','updatedAt','agent','map','side','site','ability','description','steps','difficulty','purpose','media'])) || '{"favorite":false,"origin":null}',trim(p_author))
 on conflict(owner_id,local_id) do update set payload=excluded.payload,author=excluded.author,updated_at=now() where not ascension_lineups.hidden returning id into lid;
 if lid is null then raise exception 'Публикация скрыта'; end if;
 return jsonb_build_object('publicId',lid);
end $$;
create or replace function public.ascension_feed(p_filter jsonb default '{}') returns jsonb language sql stable security definer set search_path='' as $$
 with filtered as (select l.*, (select count(*) from public.ascension_likes k where k.lineup_id=l.id) as likes
 from public.ascension_lineups l where public.ascension_current_active() and not l.hidden and public.ascension_active(l.owner_id)
 and not exists(select 1 from unnest(array['agent','map','side','difficulty']) k where coalesce(p_filter->>k,'')<>'' and l.payload->>k is distinct from p_filter->>k)
 and not exists(select 1 from unnest(array['site','ability']) k where coalesce(p_filter->>k,'')<>'' and strpos(lower(coalesce(l.payload->>k,'')),lower(p_filter->>k))=0)
 and strpos(lower(l.payload::text),lower(coalesce(p_filter->>'q','')))>0),
 page as (select * from filtered order by case when p_filter->>'sort'='Популярные' then likes else 0 end desc,published_at desc,id limit 24 offset (case when coalesce(p_filter->>'page','') ~ '^[0-9]{1,4}$' then (p_filter->>'page')::int else 0 end)*24)
 select jsonb_build_object('items',coalesce((select jsonb_agg(public.ascension_row(l) order by case when p_filter->>'sort'='Популярные' then p.likes else 0 end desc,p.published_at desc,p.id) from page p join public.ascension_lineups l on l.id=p.id),'[]'::jsonb),'total',(select count(*) from filtered))
$$;
create or replace function public.ascension_detail(p_id uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 select public.ascension_row(l) into result from public.ascension_lineups l where l.id=p_id and not l.hidden and public.ascension_active(l.owner_id) and public.ascension_current_active();
 if result is null then raise exception 'Публикация не найдена'; end if; return result;
end $$;
create or replace function public.ascension_mine() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('items',coalesce(jsonb_agg(jsonb_build_object('localId',local_id,'publicId',id,'hidden',hidden)),'[]')) from public.ascension_lineups where owner_id=auth.uid() and public.ascension_current_active()
$$;
create or replace function public.ascension_unpublish(p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
begin delete from public.ascension_lineups where public.ascension_current_active() and id=p_id and owner_id=auth.uid() and not hidden; if not found then raise insufficient_privilege; end if; return '{"ok":true}'; end $$;
create or replace function public.ascension_like(p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin if not public.ascension_current_active() or not exists(select 1 from public.ascension_lineups where id=p_id and not hidden and public.ascension_active(owner_id)) then raise insufficient_privilege; end if;
 perform pg_advisory_xact_lock(hashtext(u::text||p_id::text));
 delete from public.ascension_likes where lineup_id=p_id and user_id=u;
 if found then return '{"liked":false}'; end if;
 insert into public.ascension_likes values(p_id,u); return '{"liked":true}'; end $$;
create or replace function public.ascension_report(p_id uuid,p_reason text) returns jsonb language plpgsql security definer set search_path='' as $$
begin if not public.ascension_current_active() or coalesce(length(trim(p_reason)),0) not between 1 and 500 or not exists(select 1 from public.ascension_lineups where id=p_id and not hidden and public.ascension_active(owner_id)) then raise insufficient_privilege; end if;
 insert into public.ascension_reports_table values(p_id,auth.uid(),trim(p_reason),now()) on conflict(lineup_id,user_id) do update set reason=excluded.reason,created_at=now(); return '{"ok":true}'; end $$;
create or replace function public.ascension_reports() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin perform public.ascension_assert_staff();
 return (select jsonb_build_object('items',coalesce(jsonb_agg(jsonb_build_object('id',l.id,'title',l.payload->>'title','author',l.author,'reason',r.reason,'hidden',l.hidden)),'[]')) from public.ascension_reports_table r join public.ascension_lineups l on l.id=r.lineup_id); end $$;
create or replace function public.ascension_hide(p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
begin perform public.ascension_assert_staff(); if exists(select 1 from public.ascension_lineups where id=p_id and public.ascension_role(owner_id)='owner') and public.ascension_role(auth.uid())<>'owner' then raise insufficient_privilege; end if; update public.ascension_lineups set hidden=true where id=p_id; insert into public.ascension_moderation_log(actor,action,target,reason) values(auth.uid(),'remove_lineup',p_id::text,'Legacy moderation'); return '{"ok":true}'; end $$;
create or replace function public.ascension_media_path(p_id uuid,p_media text) returns text language plpgsql stable security definer set search_path='' as $$
declare key text;
begin select l.owner_id::text||'/'||p_media into key from public.ascension_lineups l where l.id=p_id and not l.hidden and public.ascension_active(l.owner_id) and public.ascension_current_active() and exists(select 1 from jsonb_array_elements(l.payload->'media') m where m->>'id'=p_media); if key is null then raise insufficient_privilege; end if; return key; end $$;
create or replace function public.ascension_avatar_path(p_id uuid) returns text language plpgsql stable security definer set search_path='' as $$
declare key text;
begin select p_id::text||'/'||(snapshot#>>'{data,community,profile,avatar,id}') into key from public.ascension_snapshots where public.ascension_active(p_id) and user_id=p_id and snapshot#>'{data,community,profile,public}'='true' and public.ascension_current_active(); if key is null then raise insufficient_privilege; end if; return key; end $$;
create or replace function public.ascension_profile(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path=''
as $$
declare
 s public.ascension_snapshots;
 p jsonb;
 c jsonb;
 ls jsonb;
begin
 if not public.ascension_current_active() or not public.ascension_active(p_id) then raise insufficient_privilege; end if;

 select * into s from public.ascension_snapshots where user_id=p_id;
 p:=s.snapshot#>'{data,community,profile}';
 if p->'public' is distinct from 'true'::jsonb then
  raise exception 'Профиль закрыт или не существует';
 end if;

 select coalesce(jsonb_agg(jsonb_build_object(
   'publicId',l.id,
   'localId',l.local_id,
   'title',l.payload->>'title',
   'author',l.author,'authorRole',public.ascension_role(l.owner_id),
   'authorId',case when p->'public'='true'::jsonb then l.owner_id else null end,
   'profilePublic',true
  ) order by l.published_at desc),'[]'::jsonb)
 into ls
 from public.ascension_lineups l
 where l.owner_id=p_id and not l.hidden;

 select coalesce(jsonb_agg(jsonb_build_object(
   'id',v->>'id',
   'title',v->>'title',
   'items',(
    select coalesce(jsonb_agg(i),'[]'::jsonb)
    from jsonb_array_elements(coalesce(v->'items','[]'::jsonb)) i
    where exists(select 1 from jsonb_array_elements(ls) l where l->'localId'=i)
   )
  )),'[]'::jsonb)
 into c
 from jsonb_array_elements(coalesce(s.snapshot#>'{data,community,collections}','[]'::jsonb)) v
 where v->'public'='true'::jsonb;

 return jsonb_build_object(
  'profile',jsonb_build_object(
   'nickname',p->>'nickname','role',public.ascension_role(p_id),
   'bio',p->>'bio',
   'avatar',p->'avatar',
   'riotId',p->>'riotId',
   'shareRank',coalesce(p->'shareRank','false'::jsonb),
   'public',true
  ),
  'createdAt',(select created_at from auth.users where id=p_id),
  'mains',s.mains,
  'stats',s.stats,
  'scores',coalesce(s.snapshot#>'{data,scores}',s.snapshot->'scores','{}'::jsonb),
  'collections',c,
  'lineups',ls
 );
end
$$;
create or replace function public.ascension_rank_link(p_user uuid,p_riot_id text,p_region text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.users u join public.ascension_snapshots s on s.user_id=u.id where u.id=p_user and public.ascension_active(p_user)
 and u.raw_app_meta_data#>'{ascension_riot,verified}'='true'::jsonb
 and u.raw_app_meta_data#>'{ascension_riot,rankOptIn}'='true'::jsonb
 and length(coalesce(u.raw_app_meta_data#>>'{ascension_riot,puuid}','')) between 20 and 128
 and lower(u.raw_app_meta_data#>>'{ascension_riot,riotId}')=lower(p_riot_id)
 and u.raw_app_meta_data#>>'{ascension_riot,region}'=p_region
 and lower(s.snapshot#>>'{data,community,profile,riotId}')=lower(p_riot_id))
$$;
create or replace function public.ascension_rank_get(p_id uuid,p_public_only boolean default false) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare r public.ascension_riot_ranks; p jsonb; own boolean:=auth.uid()=p_id and not coalesce(p_public_only,true);
begin
 if not public.ascension_current_active() or not public.ascension_active(p_id) then raise insufficient_privilege; end if;
 select snapshot#>'{data,community,profile}' into p from public.ascension_snapshots where user_id=p_id;
 if not own and (p->'public' is distinct from 'true'::jsonb or p->'shareRank' is distinct from 'true'::jsonb) then return null; end if;
 select * into r from public.ascension_riot_ranks where user_id=p_id;
 if not found or not public.ascension_rank_link(p_id,r.riot_id,r.region) then return null; end if;
 return r.rank;
end $$;

create function public.ascension_admin_list(p_query text default '',p_page integer default 0) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform public.ascension_assert_staff();
 return jsonb_build_object(
 'users',coalesce((select jsonb_agg(to_jsonb(x)) from (select u.id,u.email,coalesce(s.snapshot#>>'{data,community,profile,nickname}','Player') nickname,public.ascension_role(u.id) role,b.reason, b.user_id is not null banned, exists(select 1 from public.ascension_email_bans e where e.user_id=u.id) email_banned
 from auth.users u left join public.ascension_snapshots s on s.user_id=u.id left join public.ascension_bans b on b.user_id=u.id
 where strpos(lower(coalesce(u.email,'')||' '||coalesce(s.snapshot#>>'{data,community,profile,nickname}','')),lower(coalesce(p_query,'')))>0
 order by u.created_at desc,u.id limit 50 offset greatest(0,least(p_page,10000))*50) x),'[]'::jsonb),
 'lineups',coalesce((select jsonb_agg(to_jsonb(x)) from (select l.id,l.author,l.owner_id,l.payload->>'title' title,l.hidden,(select count(*) from public.ascension_reports_table r where r.lineup_id=l.id) reports from public.ascension_lineups l where not l.hidden and strpos(lower(l.author||' '||coalesce(l.payload->>'title','')),lower(coalesce(p_query,'')))>0 order by l.published_at desc,l.id limit 50 offset greatest(0,least(p_page,10000))*50) x),'[]'::jsonb),
 'emailBans',coalesce((select jsonb_agg(to_jsonb(x)) from (select email,reason,created_at from public.ascension_email_bans where strpos(email,lower(coalesce(p_query,'')))>0 order by created_at desc limit 50 offset greatest(0,least(p_page,10000))*50) x),'[]'::jsonb),
 'log',coalesce((select jsonb_agg(to_jsonb(x)) from (select action,target,actor,reason,created_at from public.ascension_moderation_log order by id desc limit 50) x),'[]'::jsonb));
end $$;
create function public.ascension_admin_ban(p_id uuid,p_email boolean,p_reason text) returns void language plpgsql security definer set search_path='' as $$
declare mail text; target_role text;
begin
 perform public.ascension_assert_staff();
 select lower(trim(email)) into mail from auth.users where id=p_id for update;
 if not found or p_id=auth.uid() then raise insufficient_privilege; end if;
 target_role:=public.ascension_role(p_id);
 if target_role='owner' or (target_role='moderator' and public.ascension_role(auth.uid())<>'owner') then raise insufficient_privilege; end if;
 if coalesce(length(trim(p_reason)),0) not between 1 and 500 then raise exception 'Укажи причину (1–500 символов)'; end if;
 insert into public.ascension_bans(user_id,reason) values(p_id,trim(p_reason)) on conflict(user_id) do update set reason=excluded.reason;
 if p_email then
 if coalesce(mail,'')='' then raise exception 'У аккаунта нет email'; end if;
 insert into public.ascension_email_bans(email,user_id,reason) values(mail,p_id,trim(p_reason)) on conflict(email) do update set user_id=excluded.user_id,reason=excluded.reason;
 end if;
 insert into public.ascension_moderation_log(actor,action,target,reason) values(auth.uid(),case when p_email then 'ban_email' else 'ban_account' end,p_id::text,trim(p_reason));
end $$;
create function public.ascension_admin_unban(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 perform public.ascension_assert_staff();
 if public.ascension_role(p_id)='owner' or (public.ascension_role(p_id)='moderator' and public.ascension_role(auth.uid())<>'owner') then raise insufficient_privilege; end if;
 delete from public.ascension_bans where user_id=p_id;
 delete from public.ascension_email_bans where user_id=p_id;
 insert into public.ascension_moderation_log(actor,action,target,reason) values(auth.uid(),'unban_account',p_id::text,'');
end $$;
create function public.ascension_admin_unban_email(p_email text) returns void language plpgsql security definer set search_path='' as $$
begin
 perform public.ascension_assert_staff();
 if exists(select 1 from public.ascension_email_bans where email=lower(trim(p_email)) and (public.ascension_role(user_id)='owner' or (public.ascension_role(user_id)='moderator' and public.ascension_role(auth.uid())<>'owner'))) then raise insufficient_privilege; end if;
 delete from public.ascension_email_bans where email=lower(trim(p_email));
 insert into public.ascension_moderation_log(actor,action,target,reason) values(auth.uid(),'unban_email',lower(trim(p_email)),'');
end $$;
-- Keep a hidden tombstone so a moderated publication cannot be republished by local_id.
create function public.ascension_admin_remove(p_id uuid,p_reason text) returns void language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 perform public.ascension_assert_staff();
 select owner_id into target from public.ascension_lineups where id=p_id for update;
 if not found then raise exception 'Публикация не найдена'; end if;
 if public.ascension_role(target)='owner' and public.ascension_role(auth.uid())<>'owner' then raise insufficient_privilege; end if;
 if coalesce(length(trim(p_reason)),0) not between 1 and 500 then raise exception 'Укажи причину (1–500 символов)'; end if;
 update public.ascension_lineups set hidden=true where id=p_id;
 insert into public.ascension_moderation_log(actor,action,target,reason) values(auth.uid(),'remove_lineup',p_id::text,trim(p_reason));
end $$;
revoke all on function public.ascension_role(uuid),public.ascension_active(uuid),public.ascension_current_active(),public.ascension_access(),public.ascension_assert_staff(),public.ascension_check_email_ban(),public.ascension_admin_list(text,integer),public.ascension_admin_ban(uuid,boolean,text),public.ascension_admin_unban(uuid),public.ascension_admin_unban_email(text),public.ascension_admin_remove(uuid,text) from public,anon,authenticated;
grant execute on function public.ascension_current_active(),public.ascension_access(),public.ascension_admin_list(text,integer),public.ascension_admin_ban(uuid,boolean,text),public.ascension_admin_unban(uuid),public.ascension_admin_unban_email(text),public.ascension_admin_remove(uuid,text) to authenticated;
commit;
