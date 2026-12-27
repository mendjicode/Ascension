# Supabase integration status

## Implemented in this branch
- Supabase browser SDK dependency.
- Environment-driven Supabase client in app/src/supabase.js.
- Isolated React auth hook supporting email magic links and Google OAuth in app/src/supabaseAuth.js.
- Initial relational schema and RLS foundation.
- Existing app authentication, snapshots, media, and community API remain untouched for safe incremental migration.

## Not yet switched
The current application still calls the Cloudflare Worker API (/api/session, /api/snapshot, /api/media, /api/workshop, /api/profiles) and its existing Google OAuth cookie session. Do not remove Worker D1/R2 bindings or old OAuth configuration yet.

A full cutover requires replacing those API flows with Supabase Auth + Postgres + Storage, migrating existing D1/R2 records, and running regression tests against the current app's offline/backup/community behavior.

## Required owner actions (later, not now)
1. Apply the reviewed SQL migration in Supabase SQL Editor.
2. Configure Auth URL allow-list for production and preview origins.
3. Enable the chosen Auth provider. Email magic-link can be used without third-party OAuth credentials; Google requires Google OAuth client credentials configured in Supabase.
4. Add Supabase URL and publishable key as Cloudflare build environment variables and redeploy after code cutover.

No secret/service-role key belongs in frontend code or Git.
