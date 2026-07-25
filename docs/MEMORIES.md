# MEMORIES.md — SangamDrive

This is the project's persistent memory. Update it after every completed task — not just at the end of a session. A future AI session (or a new human contributor) should be able to read this file alone and know exactly where the project stands, without re-reading every prior conversation.

**Rule:** every entry includes Date, Task, Files modified, Summary, Reasoning, and Next recommended task. Keep entries in reverse-chronological order (newest first) in the Changelog. The summary sections above the Changelog reflect current state only — they get edited in place, not appended to.

---

## Completed Tasks

- [x] PRD.md drafted and finalized
- [x] ARCHITECTURE.md drafted and finalized
- [x] RULES.md drafted and finalized
- [x] PHASES.md drafted and finalized
- [x] DESIGN.md drafted and finalized
- [x] MEMORIES.md scaffolded (this file)
- [x] Session persistence + Drive-independence policy documented (FR13/FR14)
- [x] Phase 1 code scaffold: `web/`, `upload-service/`, `prisma/`, DESIGN tokens, landing page, `.env.example` files, local builds verified
- [x] Phase 1 DB: Supabase project provisioned — placeholder tables + RLS via MCP `apply_migration`
- [x] Phase 2 Auth (code): Supabase SSR clients, middleware session refresh, `/login` `/signup` `/forgot-password`, `/auth/callback`, guarded `/dashboard`, logout
- [x] UI redesign: Drive-inspired palette, Plus Jakarta Sans, Lucide, theme toggle, detailed landing
- [x] Phase 3: finalized models + MCP migration `phase3_finalize_models` + AES-256-GCM crypto + unit tests
- [x] Phase 4 (code): single-account Drive connect (`drive.file`), upload-service `POST /upload`, `/accounts` + `/files` list/open/delete
- [x] Phase 5 (code): multi-account disk dashboard, storage-summary API, volume tiles, `/files?account=` filter, most-free-space upload default
- [x] Gateway folder + sync + virtual folders: full `drive` scope, `SangamDrive` root folder, sync from folder, virtual folders schema/UI
- [x] Drive-like Files UX: folder sidebar, proxied thumbnails, native image/video/PDF preview stream, root-parent normalization
- [x] Phase 6 (code, partial): `/settings` email/password/sign-out; distinct quota / rate-limit / network banners; Settings nav
- [x] Phase 7 (code): cursor pagination + Load more, storage “Updated … ago”, dynamic import upload/preview/browser, perf seed script
- [x] Phase 8 (code): node:test suite (crypto, pick, aggregate, pagination, errors, isolation), CI workflow, manual Drive checklist
- [x] Phase 9 (repo scaffolding): `DEPLOY.md`, Vercel/Render configs, health probes, README deploy section; live dashboards still operator-owned
- [x] OSS hygiene: `docs/` layout, MIT + CONTRIBUTING/SECURITY/CoC, empty env templates, auth redirect + thumbnail SSRF guards

## Current Progress

**Phase:** Phase 9 — Deployment (scaffolding + OSS security hygiene complete; live cutover pending operator dashboards).
**Status:** Deploy playbook + platform configs are in-repo. Env examples contain **no** filled secrets. Production is **not** live until a separate Supabase project, Vercel, Render, prod Google OAuth, HTTPS, and uptime monitors are wired per `docs/DEPLOY.md`.

## Pending Tasks

- [ ] Phase 9 operator: create prod Supabase + OAuth; deploy Vercel (`web/`) + Render (`upload-service/`); set prod-only secrets; DNS/HTTPS
- [ ] Phase 9 operator: UptimeRobot (or equivalent) on `/api/health` + `/health`; deliberate failure alert; practice rollback once
- [ ] Phase 9 exit: `MANUAL_TEST_PASS.md` signed against **production**
- [ ] Phase 2 remaining: enable Google Auth provider + manual persist/login checklist (prod Supabase too)
- [ ] Phase 4/5 verify: multi-account connect + storage bars + upload routing against real Drives
- [ ] Phase 6 remaining: manual error-path checklist; settings email-confirm flow on real inbox
- [ ] Phase 7 remaining: seed 2k-file check + Lighthouse baseline notes
- [ ] Phase 8 remaining: complete one signed MANUAL_TEST_PASS (dev or staging acceptable before prod)
- [ ] Phase 10: polish + docs consolidation per `PHASES.md`

## Decisions Made

- Product named **SangamDrive**.
- **Gateway folder model (2026-07-24):** Full Google `drive` scope; uploads into a root `SangamDrive` Drive folder; sync lists the user’s full My Drive into metadata; virtual folders in app UI. Google verification may be required for public apps. Scope is Google Drive only — no S3 or other providers in MVP.
- Final tech stack locked: Next.js (App Router) on Vercel + Supabase Auth + Postgres/Prisma + dedicated Express/TS upload service on Render + Google Drive API. See `ARCHITECTURE.md` §4 for full rationale.
- Two separate auth concerns confirmed and must never be conflated: Supabase platform login vs. per-account Google Drive OAuth connection.
- Earlier `drive.file`-only constraint superseded by the gateway folder model above (full `drive` scope).
- Monorepo structure chosen (`web/`, `upload-service/`, `prisma/` as siblings) over separate repos, for single source of truth on the shared Prisma schema.
- **Platform session persistence (2026-07-24):** SangamDrive sessions persist across browser restarts via Supabase cookie persistence + `autoRefreshToken`. No aggressive session timebox/inactivity timeout for MVP. Explicit logout (or password change / session revocation) ends the session. Documented as `PRD.md` FR13 + NFR "Session persistence" and `ARCHITECTURE.md` §1.3(A).
- **Drive connections independent of platform session (2026-07-24):** Connected Google accounts survive login/logout and JWT refresh. Reconnect only when a refresh token is permanently unusable (`reconnect_required`). Documented as `PRD.md` FR14 and `ARCHITECTURE.md` §1.3(B).
- **Visual system (2026-07-24):** Clay.com reference — cream canvas `#FFFAF0`, near-black CTAs, saturated feature cards, Inter 500 display with negative tracking, Lucide icons, cream footer. Custom 3D claymation replaced by SVG clay shapes until commissioned art exists.
- **Token encryption (Phase 3):** Node `aes-256-gcm` in `web/lib/crypto.ts` + `upload-service/src/lib/crypto.ts`.
- **Phase 4 single-account guard (2026-07-24):** Removed in Phase 5 — multiple `ConnectedAccount` rows allowed; reconnect upserts by `(userId, googleEmail)`.
- **Phase 5 disk UX (2026-07-24):** Dashboard “This PC” volume tiles with used/free bars; open tile → `/files?account=id`; combined storage summary via `drive.about.get` + 60s soft cache.

## Architecture Decisions

- Upload/streaming isolated to a persistent Render service because Vercel serverless functions cap request bodies at 4.5MB — incompatible with large-file streaming and the "never buffer files on our own disk" principle.
- Files are never persisted on SangamDrive's own servers, at any layer — browser streams directly to the Render service, which streams directly to Google Drive.
- Storage summary is cached and manually refreshable on the dashboard, not live-queried from Google on every page load (performance + Google API quota considerations).
- Platform JWT access tokens remain short-lived; refresh keeps the user signed in. Drive refresh tokens live encrypted in Postgres against the user id — not in the browser session.
- Docs live under `docs/` (formerly `docs/`); architecture diagram still refers to root-level doc names conceptually.
- No architecture changes that deviate from `ARCHITECTURE.md` beyond documenting the session-lifetime policy above.

## Database Changes

- Supabase project: dedicated **Sangam Drive** project (dev). Do not publish project refs or connection strings in docs.
- MCP `phase1_placeholder_models` then `phase3_finalize_models`: full `User` / `ConnectedAccount` / `File` columns, `connected_account_status` enum, RLS on, cascade deletes.
- MCP `sangamdrive_gateway_folder_and_virtual_folders`: `connected_accounts.google_root_folder_id`, `virtual_folders` table, FK from `files.virtual_folder_id`.
- Local migration SQL mirrored under `prisma/migrations/`. Pooler `prisma migrate resolve` may still fail until `DATABASE_URL` user/password format is corrected.

## API Changes

- Upload service: `GET /health` (`status`, `service`, `uptimeSec`); `POST /upload` (Bearer + multipart `file` + `connectedAccountId`) → files land in `SangamDrive` Drive folder.
- Next.js: `GET /api/health` (liveness for uptime monitors); accounts + files APIs; `POST /api/files/sync`; `GET|POST /api/folders`, `DELETE /api/folders/:id`; `GET /api/storage-summary` (`?refresh=1`); files support `accountId` / `folderId` filters.
- Next.js: `GET /auth/callback` (Supabase code exchange).

## UI Changes

- Dashboard: combined storage, Drive volume tiles (“This PC”), recent files, refresh.
- `/accounts`: multi-connect, disconnect confirm, reconnect, storage bars.
- `/files`: gateway sync, virtual folders, volume filter; upload picker with auto most-free-space.
- App shell: Dashboard | Accounts | Files.

## Known Issues

- Phase 9 exit incomplete until prod dashboards are wired and `MANUAL_TEST_PASS` is run on production (`docs/DEPLOY.md`).
- Supabase Auth leaked-password protection is disabled on the current project — enable per `SECURITY.md`.
- Google platform login requires enabling the Google provider in Supabase Auth (dev and prod projects).
- Phase 5 multi-account + storage bars need manual E2E against real Drives.
- Next.js 16 deprecates `middleware` in favor of `proxy` (kept per architecture for now).

## Technical Debt

- Two `package-lock.json` files (`/` and `web/`).
- Contact email on landing footer is a placeholder.
- Local `_prisma_migrations` may lag MCP history until pooler auth is fixed.
- Open Questions icon-library item resolved (Lucide).

## Future Improvements

- Automatic multi-account batch upload splitting.
- Optional 2FA (TOTP) for SangamDrive login.
- Cross-account virtual folders and tagging.
- Full-text/file-name search across accounts.
- Second storage provider support (e.g. Dropbox) — deferred.
- Sharing via SangamDrive-hosted links resolving to the correct underlying Google file.

## Open Questions

- [ ] Confirm 2FA excluded from MVP launch.
- [ ] Hosting budget owner for Render always-on cost.

## Changelog

### 2026-07-24 — OSS layout + security hardening
**Task:** Open-source repo structure, empty env templates, security fixes.
**Files modified:** `docs/` (from `Agnet_Guide/`), `LICENSE`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `.env.example` files, `web/.gitignore`, auth callback safe redirects, Google media URL allowlist, upload CORS reject `*`, `render.yaml`, `README.md`, `MEMORIES.md`, security guard tests.
**Summary:** Docs under `docs/`; MIT + community files; env examples ship with empty values; fixed open-redirect and thumbnail SSRF guards; removed unused service-role from upload deploy template.
**Reasoning:** Public/self-host consumers need predictable layout and no leaked placeholders or redirect/SSRF footguns.
**Next recommended task:** Operator Phase 9 cutover; enable Supabase leaked-password protection; Phase 10 polish.

### 2026-07-24 — Phase 9 deploy scaffolding
**Task:** Production deploy playbook + platform configs so cutover is checklist-driven (dashboards remain operator-owned).
**Files modified:** `docs/DEPLOY.md`, `docs/PHASES.md`, `README.md`, `web/vercel.json`, `render.yaml`, `upload-service/package.json` (`start` / `start:local`), `upload-service/src/routes/health.ts`, `web/app/api/health/route.ts`, `MEMORIES.md`.
**Summary:** Documented Vercel + Render + prod Supabase + OAuth + monitoring (UptimeRobot MVP) + rollback. Monorepo Prisma generate in Vercel/Render builds. Upload start no longer requires a `.env` file on Render. Health probes for both services.
**Reasoning:** Phase 9 acceptance needs live prod, but repo must ship the exact env matrix and rollback path first so deploy is repeatable and isolated from dev.
**Next recommended task:** Operator follows `DEPLOY.md` (prod Supabase → Vercel → Render → monitors → prod `MANUAL_TEST_PASS`); then Phase 10 polish.


### 2026-07-24 — Phase 8 testing foundation
**Task:** Automated coverage for crypto, storage math, upload target selection, errors, pagination, and cross-user ownership; CI + manual Drive pass doc.
**Files modified:** `scripts/tests/*`, `scripts/crypto-roundtrip.test.ts` (existing), `web/features/storage/aggregate.ts`, `web/features/authz/ownership.ts`, `web/lib/api-errors.ts`, `.github/workflows/ci.yml`, `docs/MANUAL_TEST_PASS.md`, `package.json`, `MEMORIES.md`.
**Summary:** `npm test` runs 15 passing unit/isolation tests (3 optional API smokes skipped without `TEST_BASE_URL`). CI blocks PRs on test failure + web build. Manual Google checklist documented for pre-prod sign-off.
**Reasoning:** Phase 8 exit needs enforced isolation and CI, not only ad-hoc checks.
**Next recommended task:** Run/sign `MANUAL_TEST_PASS.md` once; then Phase 9 production deploy wiring.

### 2026-07-24 — Phase 7 performance (pagination + dynamic imports)
**Task:** Start Phase 7 — keep `/files` and dashboard responsive under larger lists.
**Files modified:** `web/lib/pagination.ts`, files service cursor encode/decode, `progressive-file-list` Load more, storage summary “Updated … ago”, dynamic imports for browser/preview/upload, `scripts/seed-perf-files.ts`, `MEMORIES.md`.
**Summary:** Files list pages at `FILES_PAGE_SIZE` with stable name/id cursors; storage soft-cache age shown on dashboard; heavy client chunks code-split; optional local seed for 2k metadata rows.
**Reasoning:** Matches `PHASES.md` Phase 7 — pagination and caching before full virtualization (deferred; page size keeps DOM bounded).
**Next recommended task:** Seed ~2000 files against a real connected account id; confirm Load more + cached dashboard; then Phase 8 testing.

### 2026-07-24 — Phase 6 advanced features (settings + error surfaces)
**Task:** Start Phase 6 — `/settings`, distinct Drive error UI, nav link; preview already polished earlier.
**Files modified:** `web/app/(app)/settings/*`, `web/components/settings/settings-forms.tsx`, auth schemas/actions, `web/components/ui/status-banner.tsx`, upload/sync error wiring, `web/lib/google/drive.ts` + upload-service google error classification, `app-shell` Settings nav, `MEMORIES.md`.
**Summary:** Users can change email/password and sign out from Settings. Upload/sync show quota, rate-limit, network, and reconnect banners instead of generic failures. Quota 403 no longer misclassified as reconnect.
**Reasoning:** Follows `PHASES.md` Phase 6 deliverables after Drive gateway UX.
**Next recommended task:** Manual checklist of RULES §6 error paths + confirm email-change link; then Phase 7 performance.

### 2026-07-24 — Gateway folder + sync + virtual folders
**Task:** Make uploaded / folder files retrievable via a dedicated Drive folder + sync.
**Files modified:** OAuth scope constants, `web/lib/google/drive.ts`, accounts/files/folders services, upload-service google upload parents, files UI (sync + virtual folders), Prisma `googleRootFolderId` + `VirtualFolder`, PRD/RULES/MEMORIES.
**Summary:** Full `drive` scope; ensure `SangamDrive` root folder; upload into it; sync lists only that folder; virtual folders for cross-account organization.
**Reasoning:** Narrow `drive.file` could not support gateway-folder sync of files users place in Drive.
**Next recommended task:** Reconnect Drives with `drive` scope in Google Cloud consent; E2E upload→list→sync; then rename/move/preview polish.

### 2026-07-24 — Phase 5 multi-account disk dashboard (code)
**Task:** Multi-account connect, storage summary, volume-tile dashboard, filtered files, most-free-space upload default.
**Files modified:** `web/features/storage/*`, accounts/files services, dashboard/accounts/files UI, `web/lib/google/drive.ts`, `MEMORIES.md`.
**Summary:** Removed Phase 4 one-account limit; Drives show as volumes with used/free; open volume filters files; upload can auto-pick emptiest Drive.
**Reasoning:** Matches Phase 5 exit criteria and disk-style UX request.
**Next recommended task:** Manually connect 2–3 Drives and verify storage bars + upload routing; then Phase 6 polish.

### 2026-07-24 — Phase 4 single-account Drive loop (code)
**Task:** Implement connect → upload → list → preview → delete for one Google account.
**Files modified:** `web/lib/prisma.ts`, `web/lib/google/*`, `web/features/{accounts,files}`, `web/app/api/{accounts,files}/**`, `web/app/(app)/{accounts,files,dashboard}`, `web/components/{accounts,files,app}`, `upload-service` upload route + session middleware + google/prisma helpers, env examples, `prisma/schema.prisma` multi-generator outputs, `MEMORIES.md`.
**Summary:** Separate `drive.file` OAuth from Supabase login; encrypted token storage; browser uploads stream to upload-service then Google; local File rows only after Drive success; delete propagates to Drive first.
**Reasoning:** Follows `PHASES.md` Phase 4 exit criteria before multi-account complexity.
**Next recommended task:** Create Google Cloud OAuth client, fill env vars, manually verify connect/upload/delete; then Phase 5 multi-account dashboard.

### 2026-07-24 — Clay.com design reference applied
**Task:** Restyle SangamDrive marketing + shared chrome to Clay cream canvas / saturated feature cards / Inter-500 display system.
**Files modified:** `docs/DESIGN.md`, tokens, globals, layout (Inter), Button/Input, marketing landing + clay SVG hero, auth/dashboard headers, `MEMORIES.md`.
**Summary:** Replaced Drive-blue UI with Clay-adapted warm cream system; feature cards cycle pink→teal→lavender→peach→ochre→cream; cream footer; light/dark toggle retained with dark teal floors.
**Reasoning:** User provided Clay design reference as the new visual source of truth; documented substitutions (Inter for Plain Black, SVG clay shapes for 3D assets).
**Next recommended task:** Refresh localhost to review; then Phase 4 Drive connect when ready.

### 2026-07-24 — UI redesign + Phase 3 schema/crypto
**Task:** Replace AI-slop indigo UI with Drive-inspired system; verify routes; finalize Phase 3 database + encryption.
**Files modified:**
- `docs/DESIGN.md`, `MEMORIES.md`
- `web/styles/tokens.css`, `app/globals.css`, `app/layout.tsx`, marketing components, theme toggle
- `prisma/schema.prisma`, migrations, `web/lib/crypto.ts`, `upload-service/src/lib/crypto.ts`, `scripts/crypto-roundtrip.test.ts`
- Supabase MCP: `phase3_finalize_models`

**Summary:** Landing/auth/dashboard restyled (Drive blue, Plus Jakarta Sans, Lucide, light/dark/system). Verified `/` `/login` `/signup` and `/dashboard`→login redirect. Applied Phase 3 schema remotely; crypto round-trip + wrong-key tests pass.

**Reasoning:** User rejected generic indigo UI before continuing phases; Phase 3 must land before Drive connect stores real tokens.

**Next recommended task:** Enable Supabase Google login provider + test email signup. Then begin **Phase 4** (single-account Drive connect → upload → delete).

### 2026-07-24 — Phase 1 DB via MCP + Phase 2 Auth scaffold
**Task:** Finish Phase 1 database wiring with Supabase MCP; implement Phase 2 platform authentication.
**Files modified:**
- Supabase (remote): migration `phase1_placeholder_models`
- `prisma/migrations/20260724100000_phase1_placeholder_models/`
- `web/` auth stack (`lib/supabase/*`, `middleware.ts`, `(auth)/*`, `(app)/dashboard`, `features/auth/*`, `components/ui/*`, `components/auth/*`)
- `web/.env.local` / `upload-service/.env` (URL + anon/publishable via MCP keys)
- `docs/MEMORIES.md`

**Summary:** Applied placeholder schema + RLS on project `[redacted]` via MCP. Wrote publishable/anon keys into local env. Built cookie-based Supabase SSR auth with persistent session refresh, login/signup/forgot-password, OAuth callback, and guarded dashboard logout.

**Reasoning:** User asked to finish Phase 1 blockers and use Supabase MCP for the rest, then continue into Phase 2. MCP cannot return service_role secrets — those stay dashboard-only if needed later.

**Next recommended task:** (1) Supabase Dashboard → Authentication → enable Email + Google provider; add redirect `http://localhost:3000/auth/callback`. (2) Run `npm run dev:web` and test signup → dashboard → logout → login. (3) Wire Vercel/Render when ready. Do not start Phase 3 until Phase 2 checklist passes.

### 2026-07-24 — Phase 1 scaffold started (local)
**Task:** Begin Phase 1 Project Setup — monorepo skeleton, both services, Prisma placeholders, DESIGN tokens, static landing page, env examples.
**Files modified:**
- `web/` (Next.js App Router app, landing, tokens, vercel.json)
- `upload-service/` (Express + TS health service)
- `prisma/schema.prisma`
- `package.json`, `.gitignore`, `.env.example`, `README.md`, `render.yaml`
- `docs/MEMORIES.md` (this entry + progress sections)

**Summary:** Scaffolded the monorepo per `ARCHITECTURE.md` §2. Landing page builds statically. Upload service `/health` returns 200 locally. Prisma client generates. External deploy/DB wiring still required for Phase 1 exit.

**Reasoning:** Phase 1 proves deployable skeletons before auth. Local code can be completed in-repo; Supabase/Vercel/Render require account dashboards owned by the user.

**Next recommended task:** User creates Supabase (dev) + sets `DATABASE_URL`, runs `npm run prisma:migrate`, deploys `web/` to Vercel and `upload-service` to Render, confirms HTTPS landing + `/health`. Then mark Phase 1 exit criteria complete and begin Phase 2.

### 2026-07-24 — Session persistence policy locked
**Task:** Document product decision that SangamDrive platform sessions persist for normal use, and that Drive connections must not require re-OAuth after login/logout or JWT refresh.
**Files modified:**
- `docs/PRD.md` (FR13, FR14, NFR session persistence, user stories)
- `docs/ARCHITECTURE.md` (§1.3 A/B session lifetime + Drive independence)
- `docs/PHASES.md` (Phase 2 deliverables / acceptance / testing for persist + auto-refresh)
- `docs/MEMORIES.md` (this entry + Decisions / Architecture Decisions)

**Summary:** Clarified that "don't make users re-login and reconnect all Drives" is two guarantees: (1) persistent Supabase platform sessions with cookie storage + auto-refresh and no aggressive timebox for MVP; (2) Drive tokens stored in Postgres against the user id, surviving platform session lifecycle. Reconnect remains only for revoked/invalid Google refresh tokens.

**Reasoning:** User confirmed the continuous-session product goal. Absolute "never expires with no revocation" was rejected in favor of persistent + logout/revocation paths. Drive reconnect must not be conflated with platform session expiry.

**Next recommended task:** Begin `PHASES.md` → **Phase 1: Project Setup** — scaffold monorepo (`web/`, `upload-service/`, `prisma/`), init Next.js + Express health check, placeholder Prisma schema, DESIGN tokens stub, static landing page, `.env.example` files. External wiring (Supabase project, Vercel, Render) requires user credentials/dashboards.

### 2026-07-23 — Documentation phase complete
**Task:** Generate the full agent-guide documentation set (PRD, Architecture, Rules, Phases, Design, Memories) from the original project spec and finalized tech stack.
**Files modified:**
- `PRD.md` (created)
- `ARCHITECTURE.md` (created)
- `RULES.md` (created)
- `PHASES.md` (created)
- `DESIGN.md` (created)
- `MEMORIES.md` (created — this entry)

**Summary:** Took the original informal project spec (Unified Drive Gateway) plus the finalized product name (SangamDrive) and tech stack decision (Next.js/Vercel + Supabase Auth + Postgres/Prisma + Express-on-Render upload service + Google Drive API `drive.file` scope), and produced the full six-document AI-agent documentation set defining what to build, how it's structured, what rules govern implementation, the phased build order, the visual design system, and this persistent memory file.

**Reasoning:** Per the requested workflow, all planning documentation is generated and reviewed before any production code is written, so that every subsequent implementation session has a single, consistent source of truth to build against rather than re-deriving product/architecture decisions ad hoc.

**Next recommended task:** Begin `PHASES.md` → **Phase 1: Project Setup**. Specifically: scaffold the monorepo structure exactly as defined in `ARCHITECTURE.md` §2, initialize the Next.js app and Express service, create the placeholder Prisma schema, wire up Vercel and Render deployments, create the Supabase dev project, and build the static landing page. Do not begin Phase 2 (Authentication) until Phase 1's exit criteria in `PHASES.md` are met.

---

*Update this file at the end of every work session, no matter how small the change. An empty or stale Changelog is the single biggest risk to a future session resuming work correctly.*
