-- Collections group existing public lineup records; the same moderation and media rules apply.
begin;
create table public.ascension_workshop_collections (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 local_id text not null,
 title text not null,
 author text not null,
 lineup_ids uuid[] not null,
 published_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(owner_id,local_id)
);
alter table public.ascension_workshop_collections enable row level security;
revoke all on public.ascension_workshop_collections from public,anon,authenticated;

create function public.ascension_collection_row(c public.ascension_workshop_collections,p_full boolean)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('publicId',c.id,'localId',case when c.owner_id=auth.uid() then c.local_id else null end,
 'title',c.title,'author',c.author,'authorRole',public.ascension_role(c.owner_id),
 'authorId',case when s.snapshot#>'{data,community,profile,public}'='true'::jsonb then c.owner_id else null end,
 'profilePublic',coalesce(s.snapshot#>'{data,community,profile,public}'='true'::jsonb,false),
 'isOwner',c.owner_id=auth.uid(),'publishedAt',c.published_at,
 'items',coalesce((select jsonb_agg(case when p_full then public.ascension_row(l) else jsonb_build_object('publicId',l.id,'title',l.payload->>'title','agent',l.payload->>'agent','map',l.payload->>'map','side',l.payload->>'side','site',l.payload->>'site','ability',l.payload->>'ability') end order by x.ord)
 from unnest(c.lineup_ids) with ordinality x(id,ord)
 join public.ascension_lineups l on l.id=x.id and l.owner_id=c.owner_id
 where not l.hidden),'[]'::jsonb))
 from (select 1) t left join public.ascension_snapshots s on s.user_id=c.owner_id
$$;

create function public.ascension_collection_publish(p_local_id text,p_title text,p_lineups jsonb,p_author text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); item jsonb; ids uuid[]:='{}'; cid uuid; lid uuid;
begin
 if not public.ascension_current_active() then raise insufficient_privilege; end if;
 if coalesce(p_local_id,'') !~ '^[a-zA-Z0-9_-]{1,120}$'
 or coalesce(length(trim(p_title)),0) not between 1 and 100
 or coalesce(length(trim(p_author)),0) not between 1 and 60
 or jsonb_typeof(p_lineups) is distinct from 'array' or octet_length(p_lineups::text)>2000000
 then raise exception 'Invalid collection'; end if;
 if jsonb_array_length(p_lineups) not between 1 and 50
 or (select count(distinct x->>'id') from jsonb_array_elements(p_lineups) x)<>jsonb_array_length(p_lineups)
 then raise exception 'Коллекция должна содержать от 1 до 50 разных раскидок'; end if;
 perform pg_advisory_xact_lock(hashtext(u::text));
 if (select count(*) from public.ascension_workshop_collections where owner_id=u)>=200
 and not exists(select 1 from public.ascension_workshop_collections where owner_id=u and local_id=p_local_id)
 then raise exception 'Лимит коллекций'; end if;
 -- All lineup changes and collection membership commit together, or none do.
 for item in select * from jsonb_array_elements(p_lineups) loop
  lid:=(public.ascension_publish(item,p_author)->>'publicId')::uuid;
  ids:=array_append(ids,lid);
 end loop;
 insert into public.ascension_workshop_collections(owner_id,local_id,title,author,lineup_ids)
 values(u,p_local_id,trim(p_title),trim(p_author),ids)
 on conflict(owner_id,local_id) do update set title=excluded.title,author=excluded.author,
 lineup_ids=excluded.lineup_ids,updated_at=now() returning id into cid;
 return jsonb_build_object('publicId',cid);
end $$;

create function public.ascension_collection_feed(p_query text default '',p_page integer default 0,p_mine boolean default false)
returns jsonb language sql stable security definer set search_path='' as $$
 with filtered as (
 select c.* from public.ascension_workshop_collections c
 where public.ascension_current_active() and public.ascension_active(c.owner_id)
 and (not coalesce(p_mine,false) or c.owner_id=auth.uid())
 and (coalesce(p_mine,false) or exists(select 1 from public.ascension_lineups l where l.id=any(c.lineup_ids) and l.owner_id=c.owner_id and not l.hidden))
 and strpos(lower(c.title),lower(coalesce(p_query,'')))>0
 ), page as (select * from filtered order by updated_at desc,id limit 12 offset greatest(0,least(coalesce(p_page,0),10000))*12)
 select jsonb_build_object('items',coalesce((select jsonb_agg(public.ascension_collection_row(c,false) order by c.updated_at desc,c.id) from page p join public.ascension_workshop_collections c on c.id=p.id),'[]'::jsonb),
 'total',(select count(*) from filtered))
$$;

create function public.ascension_collection_detail(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 select public.ascension_collection_row(c,true) into result from public.ascension_workshop_collections c
 where c.id=p_id and public.ascension_current_active() and public.ascension_active(c.owner_id)
 and (c.owner_id=auth.uid() or exists(select 1 from public.ascension_lineups l where l.id=any(c.lineup_ids) and l.owner_id=c.owner_id and not l.hidden));
 if result is null then raise exception 'Коллекция не найдена'; end if;
 return result;
end $$;

create function public.ascension_collection_unpublish(p_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 delete from public.ascension_workshop_collections where id=p_id and owner_id=auth.uid() and public.ascension_current_active();
 if not found then raise insufficient_privilege; end if;
 return '{"ok":true}'::jsonb;
end $$;

revoke all on function public.ascension_collection_row(public.ascension_workshop_collections,boolean),
 public.ascension_collection_publish(text,text,jsonb,text),public.ascension_collection_feed(text,integer,boolean),
 public.ascension_collection_detail(uuid),public.ascension_collection_unpublish(uuid) from public,anon,authenticated;
grant execute on function public.ascension_collection_publish(text,text,jsonb,text),
 public.ascension_collection_feed(text,integer,boolean),public.ascension_collection_detail(uuid),
 public.ascension_collection_unpublish(uuid) to authenticated;
commit;
