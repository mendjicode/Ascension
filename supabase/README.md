# Deployment
1. Open the SQL Editor for the intended Supabase project. Run `migrations/202612270001_initial.sql` once against a fresh database. It is transactional; do not re-run against a previously applied schema.
2. Under Authentication > URL Configuration, set Site URL to the production Ascension origin and permit the GitHub Pages app URL and production origin as redirect URLs. Keep email verification enabled. PKCE email links should be opened on the same browser that requested them.
3. For public registration beyond Supabase's restricted default email service, configure custom SMTP. Never commit SMTP credentials or service-role keys.
4. Sign in with two different test accounts. Test local guest import, revision conflict, account isolation, publication, upload/download, likes, opt-in public profiles and logout. Then merge the feature branch into main; do not remove legacy infrastructure or migration backup until verified.
5. Existing guest JSON can be imported in profile. Old Worker data, if present, must be exported separately before retiring legacy services; no destructive migration is included.
6. Moderators are granted by an administrator only, via trusted app_metadata `ascension_admin: true`. Do not use editable user_metadata.
7. For future schema changes, add a new timestamped migration; never rewrite applied production migrations.
