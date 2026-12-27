# Ascension - data inventory and localization pre-audit

**Review date:** 2026-12-27  
**Scope:** source-code review of the GitHub `main` branch and the Supabase project configuration visible in the frontend. This is a technical pre-audit, not a review of live database contents, provider contracts, account records, or a legal opinion.

## Executive summary

The configured Supabase project is `mgzsskoigfuxdecyadsr` and the owner reports its database region is **Ireland**. The browser application directly initializes Supabase using the project URL and a publishable key. Account authentication, cloud snapshots, public community records, and uploaded media therefore use this Ireland-based Supabase project in the current implementation.

The code does **not** currently implement region-based routing, a Russian database, a separate EU database, or cross-region synchronization. Do not describe the service as regionally partitioned.

For Russian users, the current architecture needs review against the Russian personal-data localization and cross-border transfer requirements before broad public launch. For EU users, GDPR transparency, lawful bases, processor arrangements, retention, rights handling, and international transfer safeguards need verification. The legal result depends on the operator's circumstances, user targeting, actual data flows, and provider contracts.

## Data-flow inventory (confirmed from source)

| Data / feature | Current storage or processing | Notes |
|---|---|---|
| Account email, auth identity, password verification, sessions | Supabase Auth project | Sign-up, password reset, sign-in and session refresh use Supabase Auth from the browser. Passwords are handled by Supabase Auth; the application does not write plaintext passwords to its own tables. |
| Mastery scores, history, mains, achievements, settings, notes, collections, profile fields | `public.ascension_snapshots.snapshot` in Supabase Postgres | Cloud snapshot is a JSON document keyed by Supabase Auth user ID. Snapshot includes app data and preferences. |
| Profile nickname, bio, public/private flag, avatar reference, manually entered Riot ID, rank-sharing preference | Included in cloud snapshot | Manually entered Riot ID is not verified by itself. Public profile and rank-sharing are distinct settings in application logic. |
| Published lineups, author label, metadata | Supabase Postgres tables | Published lineup content is stored separately from private snapshot data. |
| Likes and reports | Supabase Postgres tables | User IDs are associated with likes/reports. |
| Avatars, images and videos | Supabase Storage bucket `ascension-media` | Private bucket; object keys include the account UUID. Access is mediated by storage policies and application RPCs. |
| Local progress/preferences | Browser LocalStorage | Guest mode and local working copy. Account-scoped local storage uses a user-specific key. |
| Local media blobs | Browser IndexedDB database `ascension-media` | Local browser copy; uploaded media also has a Supabase Storage copy when cloud sync runs. |
| Riot rank integration | Not active / gated | Existing code anticipates verified Riot metadata and explicit rank opt-in. The OAuth/RSO flow is not implemented in the inspected source. |
| HenrikDev rank provider | Server-side function design | API key is intended as a server secret; do not enable before Riot approval, provider authorization, and a compliant verified-account flow. |

## Important source locations

- `app/src/supabase.js`: hard-coded Supabase project URL and publishable key; PKCE auth flow.
- `app/src/supabaseAuth.js`: sign-up, sign-in, password reset and password update via Supabase Auth.
- `app/src/supabaseApi.js`: cloud snapshot reads/writes, Storage uploads/downloads, profile/community RPC calls.
- `app/src/cloud.js`: cloud synchronization and revision conflict handling.
- `app/src/media.js`: browser IndexedDB media storage.
- `supabase/migrations/202612270001_initial.sql`: snapshot, community, likes/reports tables, RLS and media bucket/policies.
- `app/src/community.js`: profile and community data shape, including public profile and optional rank sharing.
- `app/src/ProfileViews.jsx`: public profile rendering; Riot ID currently labelled unverified.
- `supabase/functions/riot-rank/index.ts` and `supabase/migrations/202612270003_riot_rank.sql`: gated rank integration scaffolding; not a completed Riot Sign On implementation.

## Localization and transfer assessment

### Russian users

- Current account and cloud data are processed by the Ireland Supabase project.
- The current app sends account-based data directly to that project; there is no Russian-first database or regional router in the code.
- A separate Russian database alone is not enough: registration, authentication, logs, backups, support tooling, analytics, media storage and any later replication must also be mapped.
- Before processing Russian users at scale, obtain Russian legal advice on the operator's obligations under Federal Law 152-FZ, including localization, operator notification, cross-border transfer notices/conditions, consent wording and any applicable exceptions.
- Do not assume an overseas company or a second database automatically removes Russian-law obligations.

### EU / other international users

- Confirm the actual Supabase hosting region, applicable data-processing agreement, subprocessors, retention and transfer mechanisms from the Supabase account and contract.
- If GDPR applies, document the controller identity/contact, purposes, legal bases, recipients, retention periods, data-subject rights, complaint route, and any international transfers.
- Do not claim that all data remains in the EU merely because the database region is Ireland; verify provider subprocessors, support access, backups and other services.

## Security / privacy observations

1. The frontend publishable key is expected to be public; it is not a service-role secret. Never expose a Supabase service-role key, OAuth client secret, or provider API key in frontend code or Git.
2. The current snapshot is a broad JSON payload. Before regional replication, define which fields are personal data, which are public, and which are private; avoid copying whole snapshots between regions by default.
3. Public profile visibility and rank-sharing are separate in the current UI/data model. Keep them separate and make opt-in explicit.
4. Riot ID entered by a user is not proof of account ownership. The UI currently marks it unverified; preserve this distinction until Riot Sign On is approved and implemented.
5. The existing rank function scaffolding must remain disabled until the approved RSO flow, consent, revocation, provider access and server-side secret handling are actually implemented.
6. Verify account deletion end-to-end across Supabase Auth, snapshots, community records, Storage objects, backups, logs and local browser data. The current source review does not establish a complete self-service deletion workflow.
7. Define retention periods for backups, operational logs, abuse reports and orphaned media. The code review alone cannot determine provider retention settings.

## Recommended next steps (no production changes made)

1. In Supabase Dashboard, verify the project region and export/download the current schema. Do not move or delete the current project.
2. In Supabase project settings, inspect Auth settings, Storage, enabled extensions, Edge Functions, logs, backups, and configured integrations. Record all locations and subprocessors.
3. Confirm whether the product will intentionally serve Russian residents at launch and whether account registration is open to them.
4. Ask a qualified Russian personal-data lawyer to assess 152-FZ localization, operator notification and cross-border transfer requirements for this exact data map.
5. If required, design a Russian-first registration and storage path with separate regional identity/data boundaries. Do not implement cross-region copies until a lawful transfer basis and data minimization plan are established.
6. Review GDPR applicability and Supabase's DPA/subprocessor/transfer documentation for EU-targeted users.
7. Update the Privacy Policy only after the actual architecture, legal bases, retention schedule and contact process are settled.
8. Test migration and account continuity on a staging project using synthetic accounts before any production migration.

## Not verified in this review

- Live database rows, actual user count, real stored personal data, or current storage objects.
- Supabase backup locations, support access, subprocessors, DPA status, or log retention configuration.
- Whether the operator has filed any required notices with Roskomnadzor or has a documented legal basis for each processing activity.
- Whether the production website currently links the latest legal pages.
- Production account deletion and consent withdrawal behavior.
- Riot approval, RSO credentials, or live rank provider access.

**Conclusion:** the current code clearly routes account/cloud data to Supabase Ireland. It is not yet a multi-region system. Keep the existing project intact while gathering provider configuration and legal requirements; then decide whether a Russian-first data plane is required and design the migration before changing production.
