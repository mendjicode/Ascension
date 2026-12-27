# Ascension Supabase migration

Supabase project: https://mgzsskoigfuxdecyadsr.supabase.co (Europe).

## Apply the database foundation
1. Open Supabase → SQL Editor.
2. Run `supabase/migrations/202612270001_initial.sql`.
3. Configure Google under Authentication → Providers → Google. Use the callback URL shown by Supabase in your Google OAuth client.
4. In Authentication → URL Configuration, set Site URL to `https://ascension.mgxwotblitz.workers.dev` and add the production origin to the redirect allow-list.
5. Configure Cloudflare build variables:
   - `VITE_SUPABASE_URL=https://mgzsskoigfuxdecyadsr.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...`

The publishable key is intended for browser use. Never put a Supabase secret/service-role key in the frontend or GitHub.

## Schema
- `profiles`: player profile and visibility.
- `snapshots`: private, revisioned JSON progress/workspace.
- `media`: private media metadata.
- `lineups`, `lineup_media`, `lineup_likes`, `lineup_reports`: public workshop.
- `storage.buckets`: private `ascension-media` bucket.

RLS is enabled for every app table. Snapshots and media metadata are owner-only; published lineups are readable publicly.

## Important migration status
This commit adds the Supabase database foundation only. It does NOT yet switch the running app or migrate existing user data. Keep Cloudflare D1/R2 and the current Google OAuth worker configuration intact until the app API is migrated and tested. Do not deploy this as a completed backend cutover.
