begin;

-- Public profiles expose only the explicitly intended profile fields and
-- the mastery score map. Private notes, history, settings and media refs
-- remain excluded from this response.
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
 if auth.uid() is null then raise insufficient_privilege; end if;

 select * into s
 from public.ascension_snapshots
 where user_id=p_id;

 p:=s.snapshot#>'{data,community,profile}';
 if p->'public' is distinct from 'true'::jsonb then
  raise exception 'Профиль закрыт или не существует';
 end if;

 select coalesce(
  jsonb_agg(jsonb_build_object(
   'publicId',id,
   'localId',local_id,
   'title',payload->>'title'
  )),
  '[]'::jsonb
 ) into ls
 from public.ascension_lineups
 where owner_id=p_id and not hidden;

 select coalesce(
  jsonb_agg(jsonb_build_object(
   'id',v->>'id',
   'title',v->>'title',
   'items',(
    select coalesce(jsonb_agg(i),'[]'::jsonb)
    from jsonb_array_elements(v->'items') i
    where exists(
     select 1
     from jsonb_array_elements(ls) l
     where l->'localId'=i
    )
   )
  )),
  '[]'::jsonb
 ) into c
 from jsonb_array_elements(s.snapshot#>'{data,community,collections}') v
 where v->'public'='true'::jsonb;

 return jsonb_build_object(
  'profile',jsonb_build_object(
   'nickname',p->>'nickname',
   'bio',p->>'bio',
   'avatar',p->'avatar',
   'riotId',p->>'riotId',
   'shareRank',coalesce(p->'shareRank','false'::jsonb),
   'public',true
  ),
  'createdAt',(select created_at from auth.users where id=p_id),
  'mains',s.mains,
  'stats',s.stats,
  'scores',coalesce(s.snapshot#>'{data,scores}','{}'::jsonb),
  'collections',c,
  'lineups',ls
 );
end
$$;

revoke all on function public.ascension_profile(uuid) from public,anon,authenticated;
grant execute on function public.ascension_profile(uuid) to authenticated;

commit;
