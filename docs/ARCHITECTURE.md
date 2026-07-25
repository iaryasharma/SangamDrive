# ARCHITECTURE.md — SangamDrive

This document defines how SangamDrive is built, end to end. It is the source of truth for structure and flow. `RULES.md` defines what the AI agent may and may not do while building against this architecture.

---

## 1. Application Architecture

### 1.1 Overall System Architecture

SangamDrive is split into two deployed services plus two managed platforms:

```
┌────────────────────┐        ┌──────────────────────────┐
│   Next.js App        │        │  Express Upload Service    │
│   (Vercel)            │        │  (Render, persistent)      │
│                        │        │                             │
│  - Landing page        │        │  - Receives file stream    │
│  - Auth pages          │        │    from browser             │
│  - Dashboard            │        │  - Streams it straight      │
│  - File list / delete   │        │    into Google Drive        │
│  - Connect/disconnect   │        │    (never touches disk)     │
│    Google accounts      │        │  - Validates Supabase       │
│  - Small-payload API    │        │    session before accepting │
│    routes (<4.5MB)      │        │    any bytes                 │
└──────────┬─────────────┘        └───────────┬─────────────────┘
           │                                    │
           │           ┌────────────────────────┘
           ▼           ▼
   ┌─────────────────────────┐
   │   Supabase                │
   │   - Auth (sessions,       │
   │     Google login)         │
   │   - Postgres (via Prisma) │
   │     • users                │
   │     • connected_accounts   │
   │     • files (metadata)     │
   └──────────┬─────────────────┘
              │
              ▼
   ┌─────────────────────────┐
   │   Google Drive API        │
   │   (drive scope,           │
   │    one token per           │
   │    connected account)      │
   └─────────────────────────┘
```

**Why two services instead of one?** Vercel serverless functions cap request bodies at 4.5MB, which is incompatible with streaming multi-GB files. Rather than compromise the "never buffer files on our own disk" principle, the file-streaming responsibility is isolated onto Render, which supports long-lived connections and larger payloads. Everything else — auth pages, dashboard reads, metadata writes, connect/disconnect, delete — is small-payload and stays on Vercel where deployment is simplest.

### 1.2 Data Flow (high level)

1. Browser talks to the Next.js app for everything except the actual bytes of a file being uploaded.
2. Next.js API routes read/write Postgres via Prisma for anything that's "a record about a file" (name, size, account, virtual folder) — never the file itself.
3. For an upload, the browser sends the file directly to the Render Express service (not through Next.js), along with the Supabase session token and the target `connectedAccountId`.
4. The Express service validates the session, looks up the correct encrypted Drive token for that account, decrypts it, and streams the file to the Google Drive API. Once Google confirms the upload, Express writes the resulting file metadata back into Postgres (via Prisma) and returns success to the browser.
5. For delete, Next.js calls the Google Drive API directly (small payload, no streaming involved) using the account's decrypted token, and only removes the local Postgres record after Google confirms deletion.

### 1.3 Authentication Flow

There are two entirely separate authentication concerns. They must never be conflated in code or in the schema:

**A. Platform login (who is using SangamDrive)**
- Handled entirely by Supabase Auth.
- Email/password, or "Continue with Google" (an OAuth login, not a Drive connection — no Drive scopes are requested here).
- Produces a Supabase session used to authorize every subsequent request to both Vercel and Render.
- **Session lifetime (MVP):** Configure the Supabase client with cookie-based session persistence and automatic access-token refresh (`persistSession` + `autoRefreshToken`). Access JWTs remain short-lived under the hood; refresh keeps the user signed in across page loads and browser restarts. Do not enable an aggressive Supabase session timebox or inactivity timeout for MVP — the product goal is that users do not re-login for normal ongoing use. Explicit logout (and security-sensitive actions such as password change / session revocation) clears the session. Session storage must use Supabase's supported cookie/session mechanism only — never `localStorage`/`sessionStorage` for tokens (see `RULES.md`).

**B. Google Drive account connection (whose Drive storage is being unified)**
- A custom OAuth flow, separate from login, initiated by an already-logged-in user clicking "Connect Google Account."
- Requests full `drive` scope so SangamDrive can create/manage a root `SangamDrive` folder and sync files placed there.
- On Google's redirect back, the Next.js app exchanges the code for an access + refresh token pair, encrypts both, and stores them in the `ConnectedAccount` table against the current Supabase user id.
- A single Supabase user may have zero, one, or many `ConnectedAccount` rows.
- A user can log in via "Continue with Google" using, say, `mayaA@gmail.com`, and separately connect `mayaB@gmail.com` and `mayaC@gmail.com` as storage accounts — including potentially connecting the same Google identity used for login as a storage account too, if they choose.
- **Independence from platform session:** Drive tokens live in Postgres against the user id, not in the browser session. Logging out of SangamDrive, session JWT refresh, or signing back in must not require reconnecting Drive accounts. Reconnect is only for accounts whose refresh token can no longer be used (revoked / permanently invalid) → `reconnect_required` status.

### 1.4 API Flow

- All Next.js API routes require a valid Supabase session; unauthenticated requests are rejected before touching Prisma.
- All API routes scope every Prisma query by the authenticated user's id — no route ever accepts a user id from the request body/query for data access.
- The Render upload endpoint independently validates the same Supabase session (it does not trust Next.js — it verifies the JWT itself), since it's a separate service reachable directly by the browser.
- Google Drive API calls always use a freshly-valid access token: every Drive-calling code path checks token expiry first and refreshes via the stored refresh token if needed, before making the Drive request.

### 1.5 State Management Strategy

- Server state (files, accounts, storage totals) is fetched via Next.js API routes and cached client-side with a data-fetching library (see Tech Stack) — not held in global client state, since it's a reflection of remote truth that can change (uploads, deletes) and should be revalidated, not manually synced everywhere.
- Local/UI-only state (modals open, selected upload target, form inputs) uses local component state — no global store needed for MVP scope.
- Upload progress is tracked as local state per in-flight upload, driven by progress events from the direct browser → Render request.

### 1.6 Error Flow

- Every API route returns a consistent error shape (see `RULES.md` → Error Handling) so the frontend has one place to interpret errors, not one-off parsing per route.
- Google API errors (expired token beyond refresh, revoked access, rate limit, quota exceeded) are caught at the Drive-calling layer and translated into SangamDrive's own error codes — the frontend never has to know Google's raw error shape.
- A revoked/broken connected account is marked in a degraded state in the UI (e.g., "Reconnect required") rather than silently disappearing or crashing the dashboard.

### 1.7 Loading States

- Dashboard storage totals: show cached values immediately if present, with a subtle "last updated" indicator and manual refresh, rather than blocking on a live Google call every load.
- File list: paginated with skeleton rows while fetching.
- Upload: determinate progress bar driven by upload byte progress, not a spinner, since duration can be long.
- Delete: optimistic-safe pattern — show a pending/disabled state on the row being deleted, only remove it from the list after the backend confirms Google-side deletion succeeded; roll back the pending state and show an error if it fails.

### 1.8 Deployment Architecture

- **Next.js app** → Vercel, connected to the git repo, deployed on push to `main` (with preview deployments per PR).
- **Express upload service** → Render, deployed as a persistent web service from its own repo/subfolder, also on push to `main`.
- **Database** → Supabase-managed Postgres, single instance shared by both services, accessed only via Prisma with connection pooling appropriate for serverless (Vercel) + long-lived (Render) clients.
- **Secrets** (Google OAuth client secret, token encryption key, Supabase service role key, database URL) live in each platform's environment variable settings — never committed, never hardcoded (see `RULES.md`).
- **Environments**: local dev (`.env.local`, local or dev-branch Supabase project), production. Staging is not required for MVP but the structure should not block adding one later.

---

## 2. Project Structure

Two repos (or two top-level folders in a monorepo — either is acceptable, monorepo assumed below for a single source of truth):

```
sangamdrive/
├── web/                          # Next.js app (Vercel)
│   ├── app/
│   │   ├── (marketing)/
│   │   │   └── page.tsx          # Landing page
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   └── signup/page.tsx
│   │   ├── (app)/                # Authenticated app shell
│   │   │   ├── layout.tsx        # Sidebar/header, session guard
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── files/page.tsx
│   │   │   ├── accounts/page.tsx # Connect/manage Google accounts
│   │   │   └── settings/page.tsx
│   │   ├── auth/callback/route.ts       # Supabase auth callback
│   │   ├── api/
│   │   │   ├── accounts/
│   │   │   │   ├── route.ts             # GET list, POST connect-init
│   │   │   │   ├── [id]/route.ts        # DELETE disconnect
│   │   │   │   └── google-callback/route.ts  # Drive OAuth redirect target
│   │   │   ├── files/
│   │   │   │   ├── route.ts             # GET unified file list
│   │   │   │   └── [id]/route.ts        # DELETE file, GET preview link
│   │   │   └── storage-summary/route.ts # GET aggregated totals
│   │   └── not-found.tsx        # 404
│   ├── components/
│   │   ├── ui/                  # Design-system primitives (buttons, inputs, dialogs)
│   │   ├── dashboard/           # StorageSummaryCard, AccountBreakdownChart
│   │   ├── files/               # FileTable, FileRow, UploadButton, DeleteConfirmDialog
│   │   └── accounts/            # ConnectedAccountCard, ConnectAccountButton
│   ├── features/                # Feature-scoped logic (hooks + api calls + types combined per feature)
│   │   ├── auth/
│   │   ├── accounts/
│   │   ├── files/
│   │   └── storage/
│   ├── hooks/                   # Cross-feature shared hooks
│   ├── lib/
│   │   ├── supabase/            # Supabase client (browser + server variants)
│   │   ├── prisma.ts            # Prisma client singleton
│   │   ├── google/              # Google OAuth + Drive API helper functions
│   │   ├── crypto.ts            # Token encryption/decryption helpers
│   │   └── errors.ts            # Shared error shape/classes
│   ├── types/                   # Shared TypeScript types (mirrors Prisma models where relevant)
│   ├── utils/                   # Pure helper functions (formatBytes, etc.)
│   ├── styles/                  # Global CSS, design tokens
│   ├── public/                  # Static assets
│   └── middleware.ts            # Route-level session guard for (app) routes
│
├── upload-service/               # Express + TypeScript (Render)
│   ├── src/
│   │   ├── index.ts             # Server entrypoint
│   │   ├── routes/
│   │   │   └── upload.ts        # POST /upload streaming handler
│   │   ├── middleware/
│   │   │   └── requireSession.ts # Validates Supabase JWT independently
│   │   ├── lib/
│   │   │   ├── prisma.ts
│   │   │   ├── google.ts        # Drive streaming upload helper
│   │   │   └── crypto.ts        # Shared token decryption (mirrors web/lib/crypto.ts)
│   │   └── types/
│   └── package.json
│
├── prisma/
│   └── schema.prisma             # Single schema, shared source of truth for both services
│
├── PRD.md
├── ARCHITECTURE.md
├── RULES.md
├── PHASES.md
├── DESIGN.md
└── MEMORIES.md
```

**Folder purpose summary:**
- `app/` — Next.js App Router routes; route groups `(marketing)` and `(auth)` are publicly reachable, `(app)` is session-gated.
- `components/ui/` — dumb, reusable design-system primitives only; no business logic, no data fetching.
- `components/{dashboard,files,accounts}/` — composed components specific to a feature area, may consume hooks from `features/`.
- `features/` — the real logic layer: each feature folder owns its hooks, its API-calling functions, and its local types together, so a feature can be understood by opening one folder.
- `lib/` — cross-cutting infrastructure: Supabase clients, Prisma client, Google API helpers, encryption helpers, error classes.
- `upload-service/` — intentionally minimal and single-purpose: it only knows how to authenticate a session and stream bytes to Google. It shares the Prisma schema but is otherwise decoupled from the Next.js app.
- `prisma/schema.prisma` — one schema, one migration history, referenced by both services via the same generated client (each service has its own `@prisma/client` install pointing at the same schema).

---

## 3. Pages & Routes

| Route | Purpose |
|---|---|
| `/` | **Landing page.** Public marketing page explaining SangamDrive, the problem it solves, and a call to action to sign up. |
| `/login` | Email/password login + "Continue with Google" button. |
| `/signup` | Email/password registration. |
| `/dashboard` | Authenticated home: combined storage summary, quick actions. |
| `/files` | Unified file list across all connected accounts; upload, preview, delete. |
| `/accounts` | List of connected Google accounts, per-account space used/free, connect new / disconnect existing. |
| `/settings` | SangamDrive account settings (email, password change, future: 2FA). |
| `/auth/callback` | Supabase Auth redirect handler (not user-facing UI). |
| `*` (404) | Not-found page. |

### `/` — Landing Page
- **Purpose:** Convert a visitor into a signup. Explain the "many free Drive accounts → one dashboard" value prop in plain language, mirroring the analogy style from the original spec (valet-service framing works well here).
- **Components:** Hero section with headline + CTA, "how it works" 3-step visual (connect → view → manage), trust/security callout (explicitly mention "files stay on your Google Drive" and "we never see your password"), footer.
- **Data required:** None (fully static/public).
- **Actions available:** "Sign up," "Log in" (nav), scroll-triggered CTA repeats.

### `/login`
- **Purpose:** Authenticate an existing user.
- **Components:** `AuthForm` (email/password), `GoogleLoginButton`, link to `/signup`.
- **Data required:** None until submit.
- **Actions:** Submit credentials → Supabase Auth; OAuth redirect via Google.

### `/signup`
- **Purpose:** Create a new SangamDrive account.
- **Components:** `AuthForm` (email/password + confirm), `GoogleLoginButton`, link to `/login`.
- **Data required:** None until submit.
- **Actions:** Submit → Supabase Auth `signUp`.

### `/dashboard`
- **Purpose:** At-a-glance combined state across all connected accounts.
- **Components:** `StorageSummaryCard` (used/total, progress ring), `AccountBreakdownChart` (per-account bar/list), `RecentFilesList` (last N uploads), empty state prompting "Connect your first account" if zero accounts connected.
- **Data required:** `GET /api/storage-summary`, `GET /api/accounts`, `GET /api/files?limit=5&sort=recent`.
- **Actions:** Navigate to `/accounts` (connect), navigate to `/files`.

### `/files`
- **Purpose:** The core daily-use screen — unified file browser.
- **Components:** `FileTable` (paginated), `FileRow` (name, size, source account badge, actions), `UploadButton` (opens `UploadDialog` with account picker: manual or "auto: most free space"), `DeleteConfirmDialog`, `PreviewModal`.
- **Data required:** `GET /api/files` (paginated), `GET /api/accounts` (for upload target list + free-space-based default).
- **Actions:** Upload (→ direct request to Render upload service), preview/open, delete (→ `DELETE /api/files/[id]`).

### `/accounts`
- **Purpose:** Manage the actual Google accounts behind the unified view.
- **Components:** `ConnectedAccountCard` (email, used/free space, status: healthy/reconnect-needed), `ConnectAccountButton` (initiates Google OAuth for a new connection), `DisconnectDialog` (explicit confirmation, explains files are not deleted).
- **Data required:** `GET /api/accounts`.
- **Actions:** Connect (→ `/api/accounts/google-callback` flow), disconnect (→ `DELETE /api/accounts/[id]`), reconnect (re-runs the connect flow for an existing degraded account).

### `/settings`
- **Purpose:** Manage the SangamDrive login itself.
- **Components:** `ProfileForm` (email), `PasswordChangeForm`, placeholder section for future 2FA.
- **Data required:** Current Supabase user profile.
- **Actions:** Update email, change password, sign out.

### `/auth/callback`
- **Purpose:** Not a page a user designs around — handles Supabase's OAuth redirect and exchanges the code for a session, then redirects to `/dashboard`.

### 404
- **Purpose:** Friendly not-found page with a link back to `/dashboard` (if logged in) or `/` (if not).

---

## 4. Tech Stack

| Layer | Choice | Why |
|---|---|---|
| **Framework** | Next.js (App Router) | Single framework for landing page, auth pages, dashboard, and small-payload API routes; App Router's route groups map cleanly onto public vs. authenticated sections; first-class Vercel deployment. |
| **Language** | TypeScript everywhere (web + upload-service) | Type safety across the boundary between Next.js and the Express service, especially for the shared Prisma models and API payload shapes. |
| **Database** | Postgres (via Supabase) | Relational integrity matters here (a `File` must belong to exactly one `ConnectedAccount`, which must belong to exactly one `User`) — a relational DB models this directly. Supabase gives managed Postgres with no separate ops burden. |
| **ORM** | Prisma | Type-safe queries generated from one schema shared by both the Next.js app and the Express service; migrations are explicit and reviewable. |
| **Authentication** | Supabase Auth | Email/password + Google OAuth login out of the box, session/JWT handling already solved, integrates directly with the same Supabase project as the database. |
| **UI Library** | See `DESIGN.md` for the specific component set; primitives live in `components/ui/` | Keeps a single design system rather than mixing multiple component libraries. |
| **Styling** | Tailwind CSS | Fast to build consistent, responsive UI without hand-rolled CSS files per component; pairs naturally with a `components/ui/` primitive layer. |
| **Icons** | See `DESIGN.md` | Single icon set for visual consistency. |
| **State Management** | Server-state fetching/caching library (e.g. a query-cache pattern) for remote data; React local state for UI-only state | Avoids introducing a heavy global store for what is fundamentally server data with occasional local UI state — see Section 1.5. |
| **File Upload / Streaming** | Dedicated Express + TypeScript service on Render | Only piece of the system that needs a persistent server process capable of streaming large request bodies — isolates this concern from the otherwise serverless Next.js app. |
| **File Storage** | Google Drive API, `drive` scope | Gateway model: dedicated `SangamDrive` folder per connected account, upload + sync. Broader than `drive.file`; may require Google verification for public apps. |
| **Hosting (app)** | Vercel | Zero-config Next.js deployment, preview environments per PR. |
| **Hosting (upload service)** | Render | Persistent web service support, required for large-file streaming (unlike Vercel's serverless functions). |
| **Secrets Management** | Platform environment variables (Vercel + Render dashboards) | No secrets committed to the repo; consistent with the Safety Checklist in `PRD.md`/original spec. |

*(Payments, email, monitoring, and analytics are intentionally not specified here — none are required for MVP scope per `PRD.md`; add a row and a decision when/if they become relevant.)*

---

*This document should be updated whenever a structural decision changes (new page, new service, new major dependency). Day-to-day file-level work is tracked in `MEMORIES.md`, not here.*
