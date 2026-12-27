-- Ascension Supabase schema foundation. Apply in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 nickname text not null default 'Игрок Ascension' check (char_length(nickname)<=60),
 bio text not null default '' check (char_length(bio)<=400),
 is_public boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.snapshots (
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision bigint not null default 1 check (revision>=1),
 snapshot jsonb not null,
 updated_at timestamptz not null default now()
);
create table if not exists public.media (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 object_path text not null unique,
 mime_type text not null check (mime_type in ('image/jpeg','image/png','image/webp','video/mp4','video/webm')),
 size_bytes bigint not null check (size_bytes>0 and size_bytes<=15728640),
 original_name text not null check (char_length(original_name)<=255),
 sha256 text not null check (sha256 ~ '^[a-f0-9]{64}$'),
 created_at timestamptz not null default now(),
 unique(owner_id,id)
);
create table if not exists public.lineups (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 local_id text not null,
 payload jsonb not null,
 author text not null,
 agent text not null,
 map text not null,
 side text not null,
 site text not null,
 ability text not null,
 difficulty text not null,
 search_text text not null default '',
 is_hidden boolean not null default false,
 published_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(owner_id,local_id)
);
create index if not exists lineups_public_feed on public.lineups(published_at desc) where is_hidden=false;
create index if not exists lineups_filters on public.lineups(agent,map,side,difficulty) where is_hidden=false;
create index if not exists lineups_search on public.lineups using gin(to_tsvector('simple',search_text));
create table if not exists public.lineup_media (
 lineup_id uuid not null references public.lineups(id) on delete cascade,
 media_id uuid not null references public.media(id) on delete cascade,
 primary key(lineup_id,media_id)
);
create table if not exists public.lineup_likes (
 lineup_id uuid not null references public.lineups(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(lineup_id,user_id)
);
create table if not exists public.lineup_reports (
 lineup_id uuid not null references public.lineups(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 reason text not null check(char_length(reason) between 1 and 500),
 created_at timestamptz not null default now(),
 primary key(lineup_id,user_id)
);

alter table public.profiles enable row level security;
alter table public.snapshots enable row level security;
alter table public.media enable row level security;
alter table public.lineups enable row level security;
alter table public.lineup_media enable row level security;
alter table public.lineup_likes enable row level security;
alter table public.lineup_reports enable row level security;

-- Keep this migration safe to re-apply during initial setup.
drop policy if exists "profile owner manages profile" on public.profiles;
drop policy if exists "public profiles are readable" on public.profiles;
drop policy if exists "snapshot owner access" on public.snapshots;
drop policy if exists "media owner access" on public.media;
drop policy if exists "published lineups readable" on public.lineups;
drop policy if exists "lineup owners manage lineups" on public.lineups;
drop policy if exists "published lineup media readable" on public.lineup_media;
drop policy if exists "owners manage lineup media" on public.lineup_media;
drop policy if exists "published likes readable" on public.lineup_likes;
drop policy if exists "users manage own likes" on public.lineup_likes;
drop policy if exists "users manage own reports" on public.lineup_reports;
drop policy if exists "users read own media objects" on storage.objects;
drop policy if exists "users upload own media objects" on storage.objects;
drop policy if exists "users update own media objects" on storage.objects;
drop policy if exists "users delete own media objects" on storage.objects;

create policy "profile owner manages profile" on public.profiles for all to authenticated
 using(auth.uid()=id) with check(auth.uid()=id);
create policy "public profiles are readable" on public.profiles for select to anon,authenticated using(is_public);
create policy "snapshot owner access" on public.snapshots for all to authenticated
 using(auth.uid()=user_id) with check(auth.uid()=user_id);
create policy "media owner access" on public.media for all to authenticated
 using(auth.uid()=owner_id) with check(auth.uid()=owner_id);
create policy "published lineups readable" on public.lineups for select to anon,authenticated using(not is_hidden);
create policy "lineup owners manage lineups" on public.lineups for all to authenticated
 using(auth.uid()=owner_id) with check(auth.uid()=owner_id);
create policy "published lineup media readable" on public.lineup_media for select to anon,authenticated
 using(exists(select 1 from public.lineups l where l.id=lineup_id and not l.is_hidden));
create policy "owners manage lineup media" on public.lineup_media for all to authenticated
 using(exists(select 1 from public.lineups l where l.id=lineup_id and l.owner_id=auth.uid()))
 with check(exists(select 1 from public.lineups l where l.id=lineup_id and l.owner_id=auth.uid())
 and exists(select 1 from public.media m where m.id=media_id and m.owner_id=auth.uid()));
create policy "published likes readable" on public.lineup_likes for select to anon,authenticated
 using(exists(select 1 from public.lineups l where l.id=lineup_id and not l.is_hidden));
create policy "users manage own likes" on public.lineup_likes for all to authenticated
 using(auth.uid()=user_id) with check(auth.uid()=user_id);
create policy "users manage own reports" on public.lineup_reports for all to authenticated
 using(auth.uid()=user_id) with check(auth.uid()=user_id);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('ascension-media','ascension-media',false,15728640,array['image/jpeg','image/png','image/webp','video/mp4','video/webm'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy "users read own media objects" on storage.objects for select to authenticated
 using(bucket_id='ascension-media' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "users upload own media objects" on storage.objects for insert to authenticated
 with check(bucket_id='ascension-media' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "users update own media objects" on storage.objects for update to authenticated
 using(bucket_id='ascension-media' and (storage.foldername(name))[1]=auth.uid()::text)
 with check(bucket_id='ascension-media' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "users delete own media objects" on storage.objects for delete to authenticated
 using(bucket_id='ascension-media' and (storage.foldername(name))[1]=auth.uid()::text);

create or replace function public.handle_new_user() returns trigger language plpgsql
security definer set search_path='' as $$
begin
 insert into public.profiles(id,nickname) values(new.id,'Игрок Ascension') on conflict(id) do nothing;
 return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
 for each row execute procedure public.handle_new_user();

-- Optimistic snapshot writes prevent two devices from silently overwriting each other.
create or replace function public.save_snapshot(p_expected_revision bigint, p_snapshot jsonb)
returns table(revision bigint, updated_at timestamptz)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_revision bigint;
  saved_at timestamptz := now();
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  select s.revision into current_revision
    from public.snapshots s
    where s.user_id = auth.uid()
    for update;
  if current_revision is null then
    if p_expected_revision <> 0 then
      raise exception 'Snapshot revision conflict' using errcode = '40001';
    end if;
    insert into public.snapshots(user_id, revision, snapshot, updated_at)
      values(auth.uid(), 1, p_snapshot, saved_at);
    return query select 1::bigint, saved_at;
    return;
  end if;
  if current_revision <> p_expected_revision then
    raise exception 'Snapshot revision conflict' using errcode = '40001';
  end if;
  update public.snapshots s
    set revision = current_revision + 1, snapshot = p_snapshot, updated_at = saved_at
    where s.user_id = auth.uid();
  return query select (current_revision + 1), saved_at;
end;
$$;

revoke all on function public.save_snapshot(bigint, jsonb) from public;
grant execute on function public.save_snapshot(bigint, jsonb) to authenticated;
