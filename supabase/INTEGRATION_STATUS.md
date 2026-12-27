# Supabase integration status

## Implemented in this branch
- Browser-side Supabase REST/Auth adapter in `app/src/supabase.js` (no additional runtime package dependency).
- React auth-state hook in `app/src/supabaseAuth.js`.
- Email magic-link and Google OAuth redirect initiation.
- Session restore/refresh and sign-out.
- Snapshot read and conflict-safe write RPC client.
- Initial relational schema, RLS policies, private Storage bucket and profile bootstrap trigger.
- Optimistic concurrency via `public.save_snapshot`; conflicting writes are rejected rather than silently overwriting another device's changes.
- Static safety tests in `app/test/supabase.test.js`.

## Not yet switched
The running app still uses the Cloudflare Worker API for session, snapshots, media, workshop, profiles and moderation. The new Supabase adapter is isolated and is not yet wired into those screens. This is intentional: until the database migration is applied and auth redirect settings are configured, switching would break existing users.

Keep Cloudflare D1/R2 and the current Google OAuth Worker configuration intact. Existing user data remains in the legacy backend until a tested export/import migration exists.

## Owner actions (when requested)
1. Apply `supabase/migrations/202612270001_initial.sql` in Supabase SQL Editor.
2. Set Supabase Auth Site URL and redirect allow-list to the production origin and required preview origins.
3. Configure Google OAuth provider credentials in Supabase if Google sign-in is desired. Email magic-link also requires SMTP delivery configuration for production reliability.
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the Cloudflare build environment.
5. Redeploy only after the app cutover has been reviewed and tested.

Never put a Supabase secret/service-role key in frontend code or Git. The publishable key is intended for browser use.
