# Supabase cutover (staging)
- Official Supabase SDK, PKCE email/password auth, email verification, password recovery.
- Guest saves preserved under the original localStorage key; account saves and local media are scoped by account. Guest migration is explicit.
- Private snapshots use optimistic revisions; cloud changes require a choice on conflict.
- Workshop publication, import, likes, reports, moderation and opt-in profiles are implemented over SQL functions and private Storage.
- Existing Worker routes remain as legacy code, but new frontend accesses Supabase directly.
- Local production build and PostgreSQL migration tests pass; live database migration and real email/account integration have not yet been performed.
- Do not merge main until the live migration, auth settings and two-account isolation have been checked.
