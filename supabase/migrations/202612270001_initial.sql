begin;
create table public.ascension_snapshots (
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision bigint not null check (revision>0), snapshot jsonb not null,
 stats jsonb not null default '{}', mains jsonb not null default '[]',
 updated_at timestamptz not null default now()
);
create table public.ascension_lineups (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 local_id text not null, payload jsonb not null, author text not null,
 hidden boolean not null default false, published_at timestamptz not null default now(),
 updated_at timestamptz not null default now(), unique(owner_id,local_id)
);
create table public.ascension_likes(lineup_id uuid references public.ascension_lineups(id) on delete cascade,user_id uuid references auth.users(id) on delete cascade,primary key(lineup_id,user_id));
create table public.ascension_reports_table(lineup_id uuid references public.ascension_lineups(id) on delete cascade,user_id uuid references auth.users(id) on delete cascade,reason text not null,created_at timestamptz not null default now(),primary key(lineup_id,user_id));
alter table public.ascension_snapshots enable row level security;
alter table public.ascension_lineups enable row level security;
alter table public.ascension_likes enable row level security;
alter table public.ascension_reports_table enable row level security;
revoke all on public.ascension_snapshots,public.ascension_lineups,public.ascension_likes,public.ascension_reports_table from anon,authenticated;
grant select(user_id,revision,snapshot,updated_at) on public.ascension_snapshots to authenticated;
create policy ascension_own_snapshot on public.ascension_snapshots for select to authenticated using (auth.uid()=user_id);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('ascension-media','ascension-media',false,15728640,array['image/jpeg','image/png','image/webp','video/mp4','video/webm'])
on conflict(id) do nothing;
create function public.ascension_can_read_media(p_name text) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and (
 split_part(p_name,'/',1)=auth.uid()::text
 or exists(select 1 from public.ascension_lineups l where not l.hidden and l.owner_id::text=split_part(p_name,'/',1) and exists(select 1 from jsonb_array_elements(l.payload->'media') m where m->>'id'=split_part(p_name,'/',2)))
 or exists(select 1 from public.ascension_snapshots s where s.user_id::text=split_part(p_name,'/',1) and s.snapshot#>'{data,community,profile,public}'='true'::jsonb and s.snapshot#>>'{data,community,profile,avatar,id}'=split_part(p_name,'/',2))
 ) and p_name ~ '^[0-9a-f-]{36}/[a-zA-Z0-9_-]{1,120}$'
$$;
create policy ascension_media_insert on storage.objects for insert to authenticated with check(bucket_id='ascension-media' and split_part(name,'/',1)=auth.uid()::text and name ~ '^[0-9a-f-]{36}/[a-zA-Z0-9_-]{1,120}$');
create policy ascension_media_read on storage.objects for select to authenticated using(bucket_id='ascension-media' and public.ascension_can_read_media(name));
create function public.ascension_save_snapshot(p_user uuid,p_revision bigint,p_snapshot jsonb,p_stats jsonb,p_mains jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare n bigint; u uuid:=auth.uid();
begin
 if u is null or p_user is distinct from u then raise insufficient_privilege; end if;
 if p_revision is null or p_revision<0 or jsonb_typeof(p_snapshot->'data') is distinct from 'object' or jsonb_typeof(p_snapshot->'prefs') is distinct from 'object' or octet_length(p_snapshot::text)>4000000 then raise exception 'Invalid snapshot' using errcode='22023'; end if;
 if p_revision=0 then
 insert into public.ascension_snapshots(user_id,revision,snapshot,stats,mains) values(u,1,p_snapshot,p_stats,p_mains) on conflict do nothing returning revision into n;
 else
 update public.ascension_snapshots set revision=revision+1,snapshot=p_snapshot,stats=p_stats,mains=p_mains,updated_at=now() where user_id=u and revision=p_revision returning revision into n;
 end if;
 if n is null then raise exception 'Облачная копия изменилась' using errcode='40001'; end if;
 return jsonb_build_object('revision',n);
end $$;
create function public.ascension_row(l public.ascension_lineups) returns jsonb language sql stable security definer set search_path='' as $$
 select l.payload || jsonb_build_object('publicId',l.id,'author',l.author,'authorId',case when s.snapshot#>'{data,community,profile,public}'='true'::jsonb then l.owner_id else null end,'profilePublic',coalesce(s.snapshot#>'{data,community,profile,public}'='true'::jsonb,false),'likes',(select count(*) from public.ascension_likes k where k.lineup_id=l.id),'publishedAt',l.published_at)
 from (select 1) x left join public.ascension_snapshots s on s.user_id=l.owner_id
$$;
create function public.ascension_publish(p_lineup jsonb,p_author text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); lid uuid; m jsonb;
begin
 if u is null then raise insufficient_privilege; end if;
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
create function public.ascension_feed(p_filter jsonb default '{}') returns jsonb language sql stable security definer set search_path='' as $$
 with filtered as (select l.*, (select count(*) from public.ascension_likes k where k.lineup_id=l.id) as likes
 from public.ascension_lineups l where auth.uid() is not null and not l.hidden
 and not exists(select 1 from unnest(array['agent','map','side','difficulty']) k where coalesce(p_filter->>k,'')<>'' and l.payload->>k is distinct from p_filter->>k)
 and not exists(select 1 from unnest(array['site','ability']) k where coalesce(p_filter->>k,'')<>'' and strpos(lower(coalesce(l.payload->>k,'')),lower(p_filter->>k))=0)
 and strpos(lower(l.payload::text),lower(coalesce(p_filter->>'q','')))>0),
 page as (select * from filtered order by case when p_filter->>'sort'='Популярные' then likes else 0 end desc,published_at desc,id limit 24 offset (case when coalesce(p_filter->>'page','') ~ '^[0-9]{1,4}$' then (p_filter->>'page')::int else 0 end)*24)
 select jsonb_build_object('items',coalesce((select jsonb_agg(public.ascension_row(l) order by case when p_filter->>'sort'='Популярные' then p.likes else 0 end desc,p.published_at desc,p.id) from page p join public.ascension_lineups l on l.id=p.id),'[]'::jsonb),'total',(select count(*) from filtered))
$$;
create function public.ascension_detail(p_id uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 select public.ascension_row(l) into result from public.ascension_lineups l where l.id=p_id and not l.hidden and auth.uid() is not null;
 if result is null then raise exception 'Публикация не найдена'; end if; return result;
end $$;
create function public.ascension_mine() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('items',coalesce(jsonb_agg(jsonb_build_object('localId',local_id,'publicId',id,'hidden',hidden)),'[]')) from public.ascension_lineups where owner_id=auth.uid()
$$;
create function public.ascension_unpublish(p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
begin delete from public.ascension_lineups where id=p_id and owner_id=auth.uid() and not hidden; if not found then raise insufficient_privilege; end if; return '{"ok":true}'; end $$;
create function public.ascension_like(p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin if u is null or not exists(select 1 from public.ascension_lineups where id=p_id and not hidden) then raise insufficient_privilege; end if;
 perform pg_advisory_xact_lock(hashtext(u::text||p_id::text));
 delete from public.ascension_likes where lineup_id=p_id and user_id=u;
 if found then return '{"liked":false}'; end if;
 insert into public.ascension_likes values(p_id,u); return '{"liked":true}'; end $$;
create function public.ascension_report(p_id uuid,p_reason text) returns jsonb language plpgsql security definer set search_path='' as $$
begin if auth.uid() is null or coalesce(length(trim(p_reason)),0) not between 1 and 500 or not exists(select 1 from public.ascension_lineups where id=p_id and not hidden) then raise insufficient_privilege; end if;
 insert into public.ascension_reports_table values(p_id,auth.uid(),trim(p_reason),now()) on conflict(lineup_id,user_id) do update set reason=excluded.reason,created_at=now(); return '{"ok":true}'; end $$;
create function public.ascension_reports() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin if auth.uid() is null or auth.jwt()->'app_metadata'->'ascension_admin' is distinct from 'true'::jsonb then raise insufficient_privilege; end if;
 return (select jsonb_build_object('items',coalesce(jsonb_agg(jsonb_build_object('id',l.id,'title',l.payload->>'title','author',l.author,'reason',r.reason,'hidden',l.hidden)),'[]')) from public.ascension_reports_table r join public.ascension_lineups l on l.id=r.lineup_id); end $$;
create function public.ascension_hide(p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
begin if auth.uid() is null or auth.jwt()->'app_metadata'->'ascension_admin' is distinct from 'true'::jsonb then raise insufficient_privilege; end if; update public.ascension_lineups set hidden=true where id=p_id; return '{"ok":true}'; end $$;
create function public.ascension_profile(p_id uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare s public.ascension_snapshots; p jsonb; c jsonb; ls jsonb;
begin
 if auth.uid() is null then raise insufficient_privilege; end if;
 select * into s from public.ascension_snapshots where user_id=p_id;
 p:=s.snapshot#>'{data,community,profile}';
 if p->'public' is distinct from 'true'::jsonb then raise exception 'Профиль закрыт или не существует'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('publicId',id,'localId',local_id,'title',payload->>'title')),'[]') into ls from public.ascension_lineups where owner_id=p_id and not hidden;
 select coalesce(jsonb_agg(jsonb_build_object('id',v->>'id','title',v->>'title','items',(select coalesce(jsonb_agg(i),'[]') from jsonb_array_elements(v->'items') i where exists(select 1 from jsonb_array_elements(ls) l where l->'localId'=i)))),'[]') into c from jsonb_array_elements(s.snapshot#>'{data,community,collections}') v where v->'public'='true'::jsonb;
 return jsonb_build_object('profile',jsonb_build_object('nickname',p->>'nickname','bio',p->>'bio','avatar',p->'avatar','public',true),'createdAt',(select created_at from auth.users where id=p_id),'mains',s.mains,'stats',s.stats,'collections',c,'lineups',ls);
end $$;
create function public.ascension_media_path(p_id uuid,p_media text) returns text language plpgsql stable security definer set search_path='' as $$
declare key text;
begin select l.owner_id::text||'/'||p_media into key from public.ascension_lineups l where l.id=p_id and not l.hidden and auth.uid() is not null and exists(select 1 from jsonb_array_elements(l.payload->'media') m where m->>'id'=p_media); if key is null then raise insufficient_privilege; end if; return key; end $$;
create function public.ascension_avatar_path(p_id uuid) returns text language plpgsql stable security definer set search_path='' as $$
declare key text;
begin select p_id::text||'/'||(snapshot#>>'{data,community,profile,avatar,id}') into key from public.ascension_snapshots where user_id=p_id and snapshot#>'{data,community,profile,public}'='true' and auth.uid() is not null; if key is null then raise insufficient_privilege; end if; return key; end $$;
-- Remove PostgreSQL's default PUBLIC EXECUTE privileges, including helper functions.
do $$ declare f record; begin
 for f in select p.oid::regprocedure as sig,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'ascension\_%' escape '\' loop
 execute format('revoke all on function %s from public, anon, authenticated',f.sig);
 if f.proname<>'ascension_row' then execute format('grant execute on function %s to authenticated',f.sig); end if;
 end loop;
end $$;
commit;
