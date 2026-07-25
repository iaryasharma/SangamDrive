# PHASES.md — SangamDrive

Structured build order. Each phase must be fully working and pass its exit criteria before the next phase starts. This sequencing follows the "prove the simple version before adding accounts/complexity" principle from `PRD.md`. Do not parallelize phases 1–5 — they are intentionally sequential.

---

## Phase 1 — Project Setup

**Goal:** A deployable skeleton exists for both services, with nothing functional yet, but every environment wired correctly.

**Deliverables:**
- Monorepo structure created exactly per `ARCHITECTURE.md` §2 (`web/`, `upload-service/`, `prisma/`).
- Next.js app initialized (App Router, TypeScript, Tailwind configured with `DESIGN.md` tokens stubbed in).
- Express + TypeScript service initialized in `upload-service/`, with a single health-check route.
- `prisma/schema.prisma` created with placeholder models (`User` reference stub, empty `ConnectedAccount`, empty `File`) — real fields come in Phase 3.
- Vercel project connected to `web/`, deploying successfully on push.
- Render service connected to `upload-service/`, deploying successfully on push.
- Supabase project created (dev environment); connection string and anon/service keys captured as env vars, not committed.
- Landing page (`/`) built as static content per `ARCHITECTURE.md` §3 — no auth, no data.
- `.env.example` files created for both services listing every required variable (no real values).

**Dependencies:** None — this is the starting point.

**Acceptance Criteria:**
- Visiting the Vercel deployment URL shows the landing page.
- Visiting the Render service URL's health-check route returns a 200.
- `prisma migrate dev` runs cleanly against the dev Supabase Postgres instance.
- No secrets present anywhere in the git history.

**Testing Checklist:**
- [ ] Fresh clone + install + `prisma generate` succeeds with no manual fixes.
- [ ] Landing page renders correctly on mobile and desktop viewport widths.
- [ ] Both deployments are reachable over HTTPS.

**Exit Criteria:** Both services deploy automatically on push, landing page is live, database is reachable. Nothing else is built yet — that's expected.

---

## Phase 2 — Authentication

**Goal:** A user can create a SangamDrive account and log in/out securely. No Google Drive connection yet — this phase is platform login only, per `ARCHITECTURE.md` §1.3(A).

**Deliverables:**
- Supabase Auth configured for email/password and Google OAuth login providers.
- Supabase client configured for persistent sessions: cookie-based storage, `persistSession` + `autoRefreshToken` enabled; no aggressive session timebox/inactivity timeout for MVP (per `ARCHITECTURE.md` §1.3(A) and `PRD.md` FR13).
- `/signup`, `/login` pages built per `ARCHITECTURE.md` §3.
- `/auth/callback` route implemented.
- Session-guard middleware protecting the `(app)` route group (even though it has no real content yet — a placeholder `/dashboard` that just shows "logged in as X" is sufficient for this phase).
- Logout action.
- Password reset flow (minimum: Supabase's built-in email reset).

**Dependencies:** Phase 1 complete (Supabase project, Vercel deployment exist).

**Acceptance Criteria:**
- A new user can sign up with email/password and lands on a protected page.
- A user can log in with "Continue with Google" and lands on the same protected page.
- Visiting any `(app)` route while logged out redirects to `/login`.
- Logging out clears the session and subsequent protected-route visits redirect again.
- Closing and reopening the browser keeps the user signed in (session persistence), without requiring a fresh login.
- Passwords are never visible in network responses, logs, or the database (Supabase handles hashing).

**Testing Checklist:**
- [ ] Signup with an already-registered email shows a clear error, not a silent failure.
- [ ] Invalid login credentials show a clear error.
- [ ] Session persists across a page refresh.
- [ ] Session persists across a full browser restart (cookie + auto-refresh path).
- [ ] Access JWT refresh happens transparently when the short-lived token expires; user is not bounced to `/login`.
- [ ] Explicit logout clears the session; subsequent protected-route visits redirect to `/login`.
- [ ] Rate limiting / brute-force protection on login is confirmed to be active (Supabase default or explicit config).

**Exit Criteria:** Login is solid in isolation, exactly as called for in the original build-order plan — "prove this part is solid before touching Google."

---

## Phase 3 — Database

**Goal:** The real data model exists and is provably correct, with encryption in place, before any feature writes to it.

**Deliverables:**
- Finalized `prisma/schema.prisma`: `User` (mirrors Supabase auth user via id), `ConnectedAccount` (encrypted access/refresh token, Google account email, status enum: `healthy` / `reconnect_required`), `File` (name, size, mimeType, googleFileId, connectedAccountId, virtualFolderId nullable, createdAt).
- `lib/crypto.ts` (web) and mirrored helper (upload-service) implementing token encryption/decryption using an approved library and a key sourced from environment variables.
- Migration applied to the dev database.
- Seed script (dev-only) for local testing convenience — never run against production.

**Dependencies:** Phase 1 (Postgres reachable), Phase 2 (real `User` records exist to reference).

**Acceptance Criteria:**
- Every foreign key relationship matches `ARCHITECTURE.md`: `File → ConnectedAccount → User`.
- Encrypting a token and decrypting it round-trips correctly in a test.
- No plaintext token or password ever appears in a `prisma studio` view of stored data.
- Schema changes go through `prisma migrate dev` — no manual SQL against the dev/prod database.

**Testing Checklist:**
- [ ] Unit test: encrypt → decrypt round trip for a sample token string.
- [ ] Unit test: attempting to decrypt with a wrong key fails safely (throws, doesn't return garbage silently).
- [ ] Schema review confirms cascade behavior on delete (deleting a `User` should not orphan `ConnectedAccount`/`File` rows — define explicit cascade or restrict behavior).

**Exit Criteria:** Schema is stable and encryption is verified working before any real Google tokens ever touch the database.

---

## Phase 4 — Core Features (Single Account)

**Goal:** The full connect → upload → view → delete loop works end-to-end for exactly one connected Google account, per the original spec's staged build order (steps 2–3).

**Deliverables:**
- `/accounts` page (minimum viable: one "Connect Google Account" button, one connected-account card once connected).
- Google OAuth connect flow: `drive.file` scope only, token exchange, encrypted storage into `ConnectedAccount`.
- `upload-service`: `/upload` route accepting a file stream + `connectedAccountId`, validating the Supabase session independently, streaming to Google Drive via `googleapis`, writing the resulting `File` row on success.
- `/files` page (minimum viable): list files for the one connected account, upload button, delete action.
- `DELETE /api/files/[id]`: calls Google Drive delete, then removes the local `File` row only after Google confirms.
- Preview/open action (opens the file via a Google-provided link — `webViewLink` or equivalent from the Drive API).

**Dependencies:** Phase 2 (auth working), Phase 3 (schema + encryption working).

**Acceptance Criteria:**
- A logged-in user can connect exactly one Google account and see it reflected in `/accounts`.
- A file uploaded through SangamDrive actually appears in that Google account's Drive (in a location the `drive.file` scope allows the app to see).
- The file appears in `/files` with correct name/size.
- Deleting it via `/files` removes it from the real Google Drive account, confirmed by checking Drive directly.
- An upload of a several-hundred-MB file completes without the browser request going through Vercel (confirm via network inspection that the request target is the Render service).

**Testing Checklist:**
- [ ] Upload success path (small file).
- [ ] Upload success path (large file, several hundred MB minimum, to prove streaming — not full multi-GB required yet at this phase).
- [ ] Upload failure path (e.g. simulate a Drive API error) does **not** create a `File` row.
- [ ] Delete success path, verified against real Drive state.
- [ ] Delete of a file that was already removed on Google's side is handled gracefully (no crash, clear error state).
- [ ] Session validation on the Render `/upload` route is confirmed to reject an invalid/missing token independently of Next.js.

**Exit Criteria:** Matches the original spec's own words — "prove the actual file operations work cleanly before there's more than one account to juggle."

---

## Phase 5 — Dashboard (Multi-Account)

**Goal:** Connecting a second and third account works, and the unified dashboard genuinely feels like one drive, per `ARCHITECTURE.md` §3 (`/dashboard`, `/accounts`, `/files` in their full unified form).

**Deliverables:**
- `/accounts` supports connecting multiple accounts and disconnecting any one of them (with the "your files are not deleted" confirmation copy from `DESIGN.md`).
- `GET /api/storage-summary`: aggregates used/total across all connected accounts.
- `/dashboard` fully built: `StorageSummaryCard`, `AccountBreakdownChart`, `RecentFilesList`.
- `/files` upgraded to the true unified view: files from every connected account in one paginated list, each internally tagged with source account.
- Upload target selection: manual account picker + "auto: most free space" default, computed from the same storage-summary data.
- Reconnect flow: an account whose token can no longer be refreshed shows `reconnect_required` status and a working reconnect action.

**Dependencies:** Phase 4 (single-account loop fully proven).

**Acceptance Criteria:**
- A user with 3 connected accounts sees one correct combined total on `/dashboard`.
- Files uploaded to different accounts all appear together in `/files`, correctly attributed internally.
- The "most free space" default correctly picks the account with the most free space at upload time (not a stale/cached value from page load if space has changed).
- Disconnecting an account removes it from the dashboard and file list (files remain in Google Drive, confirmed directly) without affecting the other connected accounts' data.
- A deliberately revoked Google token (revoke access from Google's account permissions page) results in the account showing `reconnect_required`, not a silent failure or crash.

**Testing Checklist:**
- [ ] 3-account connect flow, one after another, each verified independently.
- [ ] Storage summary math verified against manually checked per-account values.
- [ ] Unified file list pagination works correctly across account boundaries (not just within one account's files).
- [ ] Disconnect does not cascade-delete files from other accounts.
- [ ] Token-revoked scenario triggers `reconnect_required` state, and reconnecting restores `healthy` status.

**Exit Criteria:** "One screen for everything" is real — a user cannot tell, without deliberately looking, which underlying account any given file lives in.

---

## Phase 6 — Advanced Features

**Goal:** Optional MVP-adjacent features that improve trust and usability without expanding core scope. (Per `PRD.md` §13, true "future roadmap" items like batch-splitting are explicitly **not** in this phase — they're a separate future project, not part of MVP hardening.)

**Deliverables:**
- `/settings` page: email/password management, sign-out.
- Empty states for zero-accounts and zero-files scenarios, per `DESIGN.md`.
- Improved error surfaces: Drive quota-exceeded, Drive rate-limit, and network-failure states each have a distinct, correctly worded UI state (not a generic "something went wrong").
- Preview modal polish (in-app preview where feasible, fallback to opening Google's viewer link).

**Dependencies:** Phase 5 complete.

**Acceptance Criteria:**
- Every error path identified in `RULES.md` §6 has a corresponding, testable UI state — no unhandled error falls through to a raw crash or blank screen.
- Settings changes (email, password) correctly update Supabase Auth and are reflected immediately.

**Testing Checklist:**
- [ ] Simulate each documented error class (auth, validation, Drive quota, Drive rate-limit, network) and confirm the correct UI state appears.
- [ ] Settings changes persist across a session refresh.

**Exit Criteria:** The app no longer has any known unhandled error path for the MVP feature set.

---

## Phase 7 — Performance Optimization

**Goal:** The app holds up under realistic multi-account, multi-file usage, per `RULES.md` §7.

**Deliverables:**
- Pagination tuned and confirmed efficient at the Prisma query level (indexed correctly on `connectedAccountId`/`userId`).
- Storage summary caching behavior implemented (cached value + manual refresh, not a live Google call on every dashboard load) per `ARCHITECTURE.md` §1.7.
- Dynamic imports applied to heavier client bundles (chart library, upload dialog).
- List virtualization added to `/files` if realistic file counts (test with a seeded few thousand rows) show rendering slowdown.
- Image optimization confirmed for any landing-page or UI imagery.

**Dependencies:** Phase 5 complete (real multi-account data flows exist to test against).

**Acceptance Criteria:**
- `/files` remains responsive (no visible jank) with a seeded dataset of at least 2,000 files across 3 accounts.
- Dashboard load time with cached storage summary is near-instant; a manual refresh correctly re-queries Google.
- Lighthouse or equivalent performance check on the landing page and dashboard meets a reasonable baseline (no specific number mandated here — establish one when this phase starts, based on measured baseline).

**Testing Checklist:**
- [ ] Seeded large dataset test on `/files`.
- [ ] Network tab confirms dashboard doesn't call Google Drive directly on every load.
- [ ] Bundle size check confirms dynamic imports are actually code-split (not bundled into the main chunk).

**Exit Criteria:** Performance is validated against realistic data volume, not just the small dev dataset used in earlier phases.

---

## Phase 8 — Testing

**Goal:** Automated coverage exists for the paths that matter most — auth, token handling, upload, delete, and cross-user isolation.

**Test runner (locked):** Node.js built-in `node:test` via `tsx --test` (`npm test`). No second runner for MVP.

**Deliverables:**
- Unit tests: encryption round-trip, storage-summary aggregation math, "most free space" selection logic, error-shape helpers.
- Integration tests: each API route's happy path and its auth/authorization rejection paths (missing session, wrong-user resource access).
- End-to-end test(s): full signup → connect account (can be mocked/stubbed against a Google API test double for CI) → upload → view → delete flow.
- A documented manual test pass against a **real** Google account (not mocked) before every production deploy, since Drive API behavior at the edges (quota, revoked tokens) is hard to fully simulate.

**Dependencies:** Phases 2–7 complete — testing validates what's already built, it doesn't lead construction.

**Acceptance Criteria:**
- Cross-user isolation is explicitly tested: User A's API calls can never read/modify User B's accounts or files, verified by an automated test, not just code review.
- CI runs the full automated suite on every PR and blocks merge on failure.

**Testing Checklist:**
- [ ] Unit test suite passes.
- [ ] Integration test suite passes, including negative/authorization cases.
- [ ] E2E happy-path passes in CI.
- [ ] Manual real-Google-account pass completed and signed off.

**Exit Criteria:** Confidence exists that the security and correctness guarantees in `RULES.md` are actually enforced, not just described.

---

## Phase 9 — Deployment

**Goal:** Production environment is live, correctly configured, and separated from dev.

**Deliverables:**
- Production Supabase project (separate from dev), production Vercel and Render environments with production env vars set.
- Production Google OAuth client configured (separate from any dev/test OAuth client), with correct authorized redirect URIs.
- Domain configured (if applicable) with HTTPS enforced.
- Basic uptime/error monitoring on both services — **MVP choice:** Vercel/Render health + UptimeRobot (or Better Stack) pinging `/api/health` and `/health` (see `DEPLOY.md`).
- Rollback plan documented (how to redeploy the previous known-good version on both Vercel and Render).

**Repo scaffolding (done):** `docs/DEPLOY.md`, monorepo-aware `web/vercel.json` + `render.yaml`, upload `npm start` without `--env-file`, `GET /api/health` + enriched `GET /health`, root README deploy section.

**Operator steps (dashboard — required for exit):** create prod Supabase + OAuth client, wire Vercel/Render env vars, DNS/HTTPS, uptime monitors, run `MANUAL_TEST_PASS.md` on prod, practice rollback once.

**Dependencies:** Phase 8 complete — nothing goes to production without passing the test suite.

**Acceptance Criteria:**
- A real user can complete the full signup → connect → upload → delete flow against production, using a real Google account.
- Production secrets are confirmed distinct from dev secrets (separate Google OAuth client, separate encryption key, separate database).
- A deliberate test error is confirmed to appear in the monitoring tool.

**Testing Checklist:**
- [ ] Full manual flow test against production.
- [ ] Confirm dev and prod databases are fully isolated (no shared connection string).
- [ ] Confirm rollback procedure actually works (test it once, don't just document it).

**Exit Criteria:** Production is live, monitored, and has a proven rollback path.

---

## Phase 10 — Polish & Documentation

**Goal:** The product feels finished, and the documentation set is left in a state where a new contributor (or a future AI session) can pick up work with full context.

**Deliverables:**
- Visual polish pass against `DESIGN.md` on every page — spacing, empty states, loading states, responsive breakpoints double-checked.
- Copy pass on all user-facing text (error messages, confirmations, empty states) against `DESIGN.md`'s content guidelines.
- `MEMORIES.md` fully populated with the real history of what was built, decisions made, and known issues (this should already have been updated incrementally through every prior phase — this step is a final consolidation pass, not the first time it's touched).
- README at repo root: setup instructions, how to run both services locally, how to run tests, how to deploy.
- Final review of `PRD.md`, `ARCHITECTURE.md`, and `RULES.md` against what was actually built — update any drift.

**Dependencies:** Phase 9 complete.

**Acceptance Criteria:**
- A new developer can follow the README alone to get a working local environment.
- Every documentation file accurately reflects the shipped product — no stale sections describing planned-but-unbuilt behavior without being clearly marked as roadmap.
- Responsive check completed on real mobile viewport widths, not just browser devtools resize, for the core flows.

**Testing Checklist:**
- [ ] Fresh-machine README walkthrough by someone who didn't build the app.
- [ ] Full manual pass through every page on a real mobile device.
- [ ] Documentation cross-check: every feature in `PRD.md` §6 (Core Features) has a corresponding, working, polished implementation.

**Exit Criteria:** MVP is complete, documented, deployed, and ready to be handed off or opened to real users.

---

*Do not begin implementation work outside the current phase's deliverables. If a task seems to require jumping ahead (e.g. building batch-splitting during Phase 4), flag it — per `RULES.md` AI Boundaries, scope changes are discussed before they're built.*
