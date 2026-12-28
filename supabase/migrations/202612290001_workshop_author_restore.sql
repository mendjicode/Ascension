-- Author-only restoration metadata for published Workshop content.
begin;
create or replace function public.ascension_row(l public.ascension_lineups) returns jsonb
language sql stable security definer set search_path='' as $$
 select l.payload || jsonb_build_object(
  'publicId',l.id,'localId',l.local_id,'author',l.author,
  'authorRole',public.ascension_role(l.owner_id),
  'authorId',case when s.snapshot#>'{data,community,profile,public}'='true'::jsonb then l.owner_id else null end,
  'profilePublic',coalesce(s.snapshot#>'{data,community,profile,public}'='true'::jsonb,false),
  'isOwner',auth.uid()=l.owner_id,
  'likes',(select count(*) from public.ascension_likes k where k.lineup_id=l.id),
  'publishedAt',l.published_at
 )
 from (select 1) x left join public.ascension_snapshots s on s.user_id=l.owner_id
$$;
create or replace function public.ascension_mine() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('items',coalesce((
  select jsonb_agg(public.ascension_row(l) order by l.published_at desc,l.id)
  from public.ascension_lineups l
  where l.owner_id=auth.uid() and not l.hidden and public.ascension_current_active()
 ),'[]'::jsonb))
$$;
commit;
