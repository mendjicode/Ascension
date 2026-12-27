begin;
create table public.ascension_riot_ranks(
 user_id uuid primary key references auth.users(id) on delete cascade,
 riot_id text not null, region text not null check(region in ('eu','na','ap','kr','br','latam')),
 rank jsonb, last_attempt timestamptz not null default now(), claim uuid not null default gen_random_uuid()
);
alter table public.ascension_riot_ranks enable row level security;
revoke all on public.ascension_riot_ranks from public,anon,authenticated;
-- Trusted OAuth integration alone may write app_metadata; never use user_metadata.
create function public.ascension_rank_link(p_user uuid,p_riot_id text,p_region text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.users u join public.ascension_snapshots s on s.user_id=u.id where u.id=p_user
 and u.raw_app_meta_data#>'{ascension_riot,verified}'='true'::jsonb
 and u.raw_app_meta_data#>'{ascension_riot,rankOptIn}'='true'::jsonb
 and length(coalesce(u.raw_app_meta_data#>>'{ascension_riot,puuid}','')) between 20 and 128
 and lower(u.raw_app_meta_data#>>'{ascension_riot,riotId}')=lower(p_riot_id)
 and u.raw_app_meta_data#>>'{ascension_riot,region}'=p_region
 and lower(s.snapshot#>>'{data,community,profile,riotId}')=lower(p_riot_id))
$$;
create function public.ascension_rank_claim(p_user uuid,p_riot_id text,p_region text) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.ascension_riot_ranks; token uuid:=gen_random_uuid();
begin
 if not public.ascension_rank_link(p_user,p_riot_id,p_region) then raise insufficient_privilege; end if;
 perform pg_advisory_xact_lock(hashtext(p_user::text));
 select * into r from public.ascension_riot_ranks where user_id=p_user;
 if found and r.last_attempt>now()-interval '15 minutes' then
 return jsonb_build_object('allowed',false,'rank',case when lower(r.riot_id)=lower(p_riot_id) and r.region=p_region then r.rank else null end); end if;
 insert into public.ascension_riot_ranks(user_id,riot_id,region,claim) values(p_user,p_riot_id,p_region,token)
 on conflict(user_id) do update set riot_id=excluded.riot_id,region=excluded.region,last_attempt=now(),claim=token,
 rank=case when lower(ascension_riot_ranks.riot_id)=lower(excluded.riot_id) and ascension_riot_ranks.region=excluded.region then ascension_riot_ranks.rank else null end;
 return jsonb_build_object('allowed',true,'claim',token);
end $$;
create function public.ascension_rank_store(p_user uuid,p_riot_id text,p_region text,p_rank jsonb,p_claim uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.ascension_rank_link(p_user,p_riot_id,p_region) then raise insufficient_privilege; end if;
 if jsonb_typeof(p_rank) is distinct from 'object' or octet_length(p_rank::text)>1500 or p_rank->>'riotId' is distinct from p_riot_id or p_rank->>'region' is distinct from p_region then raise exception 'Invalid rank'; end if;
 update public.ascension_riot_ranks set rank=p_rank where user_id=p_user and claim=p_claim and riot_id=p_riot_id and region=p_region;
 if not found then raise exception 'Stale rank refresh'; end if;
end $$;
create function public.ascension_rank_get(p_id uuid,p_public_only boolean default false) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare r public.ascension_riot_ranks; p jsonb; own boolean:=auth.uid()=p_id and not coalesce(p_public_only,true);
begin
 if auth.uid() is null then raise insufficient_privilege; end if;
 select snapshot#>'{data,community,profile}' into p from public.ascension_snapshots where user_id=p_id;
 if not own and (p->'public' is distinct from 'true'::jsonb or p->'shareRank' is distinct from 'true'::jsonb) then return null; end if;
 select * into r from public.ascension_riot_ranks where user_id=p_id;
 if not found or not public.ascension_rank_link(p_id,r.riot_id,r.region) then return null; end if;
 return r.rank;
end $$;
revoke all on function public.ascension_rank_link(uuid,text,text),public.ascension_rank_claim(uuid,text,text),public.ascension_rank_store(uuid,text,text,jsonb,uuid),public.ascension_rank_get(uuid,boolean) from public,anon,authenticated;
grant execute on function public.ascension_rank_claim(uuid,text,text),public.ascension_rank_store(uuid,text,text,jsonb,uuid) to service_role;
grant execute on function public.ascension_rank_get(uuid,boolean) to authenticated;
commit;
