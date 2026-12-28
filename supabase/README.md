# Deployment
1. Open the SQL Editor for the intended Supabase project. Run `migrations/202612270001_initial.sql` once against a fresh database. It is transactional; do not re-run against a previously applied schema.
2. Under Authentication > URL Configuration, set Site URL to the production Ascension origin and permit the GitHub Pages app URL and production origin as redirect URLs. Keep email verification enabled. PKCE email links should be opened on the same browser that requested them.
3. For public registration beyond Supabase's restricted default email service, configure custom SMTP. Never commit SMTP credentials or service-role keys.
4. Sign in with two different test accounts. Test local guest import, revision conflict, account isolation, publication, upload/download, likes, opt-in public profiles and logout. Then merge the feature branch into main; do not remove legacy infrastructure or migration backup until verified.
5. Existing guest JSON can be imported in profile. Old Worker data, if present, must be exported separately before retiring legacy services; no destructive migration is included.
6. Moderators are granted by an administrator only, via trusted app_metadata `ascension_admin: true`. Do not use editable user_metadata.
7. For future schema changes, add a new timestamped migration; never rewrite applied production migrations.

## Public profile matrix and lineup author links
Apply `migrations/202612270005_public_profile_links.sql` after `202612270004_public_profile_matrix.sql`. It refreshes the public profile RPC to return the saved score map and safe author metadata for published lineups. Expose `public.ascension_profile` through Data API after applying the migration.

## VALORANT rank integration
Apply `migrations/202612270003_riot_rank.sql`. The rank table is not writable by client accounts; public rank lookup checks both public profile and explicit rank sharing. The HenrikDev v3 adapter queries only a verified PUUID, not arbitrary typed names. The provider's peak is all-time (the act is indicated if available), not necessarily the current act.
Before enabling: obtain Riot's approval and implement Riot Sign On with explicit opt-in. The trusted server OAuth callback (not implemented here) must set `app_metadata.ascension_riot` to {verified:true,rankOptIn:true,puuid,riotId,region} only after successful verification and remove/revoke it on disconnect. Never set these fields from user input or user_metadata. Register and obtain an authorized HenrikDev API key if using that provider. Deploy `supabase functions deploy riot-rank --no-verify-jwt` (the function validates every bearer token via Auth itself). Set the secrets `HENRIK_API_KEY` and `RIOT_RANK_ENABLED=true` only after approval and verified OAuth implementation. Do not put keys in frontend or GitHub. Verify with two separate accounts and opt-out before enabling in production. No fake rank is shown during setup.


## Workshop author restore and unpublish
Apply `migrations/202612290001_workshop_author_restore.sql` after `202612270006_moderation.sql` and before publishing the matching client. It adds an owner-only marker to Workshop publication responses and returns the author's full published lineup metadata from `ascension_mine`. The client offers two separate actions: restore the original media and local lineup before unpublishing, or unpublish without downloading. The migration does not change or delete existing local snapshots, lineup ratings, history, progress, or storage objects.

## Owner and moderation
Apply `migrations/202612270006_moderation.sql` after migration 005, before publishing the new client. Existing staff can be recognized by trusted `ascension_admin`; the new trusted `raw_app_meta_data.ascension_role` supports `owner`, `moderator` and `subscriber`. Default is `player`. Assign the owner only through the trusted Auth admin API or SQL Editor to a verified existing UUID; never match a nickname or trust user metadata. Example (replace the placeholder UUID):

```sql
update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"ascension_role":"owner"}'::jsonb where id = '<VERIFIED_OWNER_UUID>'::uuid;
```

The moderation panel is in Profile. Removed publications are hidden tombstones (preventing re-publication with the same local ID), with a moderation audit record. Account bans block the authenticated application, including stale JWTs, and optional email bans reject Auth inserts/changes. Guests can still use the local-only app. Email unban does not lift an account ban unless the account is also unbanned. Use the private Storage dashboard/API to remove a deleted user's objects before deleting that Auth account; database foreign keys cascade snapshots and workshop posts. For email replacement, use the existing owner's email-change flow, confirming the new email as required by Auth; the user's UUID and progress remain unchanged. Never commit personal emails, admin secrets, or live user identifiers.


## Public Workshop collections
Run `migrations/202612290002_workshop_collections.sql` after the author-restore migration. Users can select multiple local lineups, publish a collection of 1–50 originals atomically, browse collection publications and import them in one local save. Members are the same public lineup records as in the regular Workshop: they retain existing likes and moderation, and individual removals immediately disappear from collections. Unpublishing the collection removes the grouping only; individual posts remain online. Downloaded collections retain attribution and cannot be republished as originals.


## Media upload limits
Apply `migrations/202612290003_media_upload_limits.sql` to the Supabase project to raise the private `ascension-media` bucket limit to 30 MB. The app now accepts images up to 10 MB and videos up to 30 MB; per-account storage quota remains unchanged.
