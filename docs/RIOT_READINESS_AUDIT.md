# Riot Developer Portal readiness audit

Audit date: 2026-12-27  
Repository: https://github.com/mendjicode/Ascension  
Audited ref: `main` (commit `23c02f4011907dfa8238ed162e2a8b34aa7e3ebd`)  
Working branch: `audit/riot-readiness-2026-12-27`

## Executive summary

Ascension is a substantial VALORANT companion app with agent/map mastery tracking, public player profiles, a lineup workshop, cloud accounts, user-controlled profile visibility, moderation, and privacy/terms pages. It is a credible candidate to prepare for a Riot Production Application review.

It is **not yet ready to claim or use official Riot integration**. The repository contains rank-integration scaffolding, but no Riot Sign On authorization/callback implementation was found in the audited tree. The rank edge function deliberately requires trusted `app_metadata.ascension_riot` values and remains disabled unless `RIOT_RANK_ENABLED=true`; those values must only be written by a verified, trusted OAuth callback after Riot approval.

Do not enable the rank function or describe the app as Riot-connected until Riot approval, the official RSO flow, and an approved data source are in place.

## What is already present

- React/Vite VALORANT mastery application with agent/map matrix and progression visuals.
- Supabase authentication, private snapshots, media storage, and synchronization.
- Community workshop, publication controls, reports, moderation roles, and moderation audit log.
- Public player profiles with explicit profile visibility.
- Separate `shareRank` preference and server-side rank visibility checks.
- Privacy Policy and Terms of Service pages.
- Rank adapter tests and SQL tests covering trusted-link gating and public/private rank visibility.
- Recent GitHub Pages build/deployment runs completed successfully.

## Blockers before a Riot submission

### P0 - Official Riot integration is not implemented

Files inspected:
- `supabase/functions/riot-rank/index.ts`
- `supabase/functions/riot-rank/rank.mjs`
- `supabase/migrations/202612270003_riot_rank.sql`
- `supabase/README.md`

The edge function expects a trusted `app_metadata.ascension_riot` object containing `verified`, `rankOptIn`, `puuid`, `riotId`, and `region`. The repository documentation explicitly says the trusted RSO callback is not implemented. No Riot OAuth start/callback/disconnect handler or RSO client configuration was found in the audited repository tree.

Required:
1. Obtain Riot approval for the relevant product/API access.
2. Implement the official RSO authorization flow using Riot's approved configuration and callback requirements.
3. Validate state/nonce and the returned identity server-side; never trust a user-supplied PUUID or user-editable metadata.
4. Store only the minimum identity data required, in trusted server-managed metadata.
5. Implement disconnect/revocation that clears the trusted link and cached rank.
6. Keep rank display opt-in separate from account linking and profile visibility.
7. Test successful linking, denial, replay/state mismatch, disconnect, changed Riot ID, private profile, rank opt-out, and account deletion.

### P0 - Rank data provider needs Riot-policy approval

The current adapter fetches ranked data from HenrikDev's third-party API, not directly from an official Riot endpoint. The adapter is server-side and uses a verified PUUID, but this alone does not establish that the data source is approved for the intended Riot product.

Required:
- Confirm with Riot that the proposed data source and display/use case are permitted, or replace it with an approved source.
- Do not call the current third-party result "official Riot API data".
- Keep `RIOT_RANK_ENABLED` unset/false until approval and RSO are complete.
- Clearly disclose provider/source and refresh cadence to users if Riot permits this approach.

### P1 - Legal and privacy readiness is incomplete

Files inspected:
- `app/public/privacy.html`
- `app/public/terms.html`

Both pages exist and contain useful disclosures. However, the Privacy Policy still contains an internal pre-launch note saying the operator should review the policy and ensure the production configuration/deletion process matches it. The Terms page similarly contains an internal note asking for governing-law, consumer-rights, and legal review details.

Required:
- Remove internal editorial notes only after the actual missing information has been resolved.
- Specify the operator's contact details and applicable legal terms accurately.
- Document Supabase and other processors, data locations/transfers, retention, deletion, and the actual account-deletion procedure.
- Ensure consent and withdrawal language matches the actual UI and backend.
- Review GDPR/ePrivacy and other applicable requirements with qualified counsel before public launch. This audit is not legal advice.

### P1 - Public-facing product explanation is missing

The audited app has no dedicated `About` / product explanation route in its current navigation. The Riot submission should include a concise product overview explaining:
- the target VALORANT player problem;
- how agent/map mastery self-assessment works;
- how the lineup workshop supports learning and knowledge sharing;
- what data is collected and what is optional;
- why Ascension is not an alternative MMR/ELO/rank system.

Do not market mastery scores as an official Riot rating or a competitive matchmaking/rank replacement.

### P1 - CI does not appear to run the test suite

The repository has Node test files under `app/test`, including Supabase, moderation, rank, profile, and API tests. The inspected recent Actions runs are named "pages build and deployment"; no `.github/workflows` files were present in the audited tree.

Required:
- Add a CI workflow that runs `npm ci`, `npm test`, and `npm run build` on pull requests and pushes.
- Keep production deployment gated on successful tests/build.
- Run a fresh end-to-end test against a separate staging Supabase project before release.

### P1 - Deployment and backend cutover must be verified

`supabase/INTEGRATION_STATUS.md` records that the Supabase cutover is in personal beta, that only migration 001 had been applied to the live project at the time of that note, that custom SMTP and real signup/device-sync tests remained, and that Cloudflare deployment had not been checked. The repo also retains a legacy Cloudflare Worker backend.

Required:
- Reconcile the integration status document against the actual live Supabase project and production deployment.
- Confirm all required migrations (001-006) are applied in order to staging and production as appropriate.
- Configure custom SMTP and verify signup, confirmation, password reset, and email change.
- Verify Cloudflare's deployed frontend/API routing matches the Supabase-backed client and does not accidentally expose or rely on stale legacy endpoints.
- Never commit service-role keys, OAuth client secrets, SMTP credentials, or other server secrets.

### P2 - Domain and ownership verification

The current public origin uses `workers.dev`. A custom domain is recommended for a stable, professional submission and long-term ownership, but it is not a substitute for any Riot-required verification step. Complete Riot's exact ownership-verification procedure after the application is created.

## Submission checklist

- [ ] Product description and target users finalized.
- [ ] Product demo and public test account prepared.
- [ ] Riot policy review confirms the mastery/workshop use case is permitted.
- [ ] Production Application submitted and approved.
- [ ] RSO approved and implemented, including opt-in and disconnect.
- [ ] Rank source/use approved; no unsupported third-party data presented as official.
- [ ] Privacy Policy and Terms finalized and consistent with production behavior.
- [ ] Account deletion and privacy-request process works.
- [ ] Custom SMTP and full account lifecycle verified.
- [ ] Staging migration and end-to-end tests pass.
- [ ] CI runs tests/build and gates deployment.
- [ ] Domain and Riot ownership verification completed.
- [ ] Production secrets stored only in provider secret management.

## Audit boundary

This is a repository/source review, not a penetration test or a live infrastructure audit. It does not verify Supabase dashboard settings, Cloudflare production configuration, DNS ownership, email deliverability, Riot Developer Portal account state, or live user flows. Those require separate staging/production checks and access to the relevant provider dashboards.
