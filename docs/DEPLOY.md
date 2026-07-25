# DEPLOY.md — SangamDrive production

**Production domain:** `https://sangamdrive.aryasharma.in`

Dev and production must stay fully isolated: separate Supabase project, Google OAuth client, encryption key, and env vars. Never reuse local/dev secrets in production.

---

## Architecture

| Piece | Platform | Notes |
|---|---|---|
| Next.js `web/` | **Vercel** | Root Directory = `web` · custom domain below |
| Express `upload-service/` | **Render** | Blueprint `render.yaml` · **Free** plan (sleeps when idle) |
| Postgres + Auth | **Supabase** | New **production** project only |
| Drive OAuth | **Google Cloud** | New OAuth Web client for prod redirect URIs |
| Shared rate limits | **Upstash Redis** | REST on Vercel only (`fancy-duckling-119568`) |

**Canonical URLs after cutover**

| Service | URL |
|---|---|
| App (Vercel) | `https://sangamdrive.aryasharma.in` |
| Auth callback | `https://sangamdrive.aryasharma.in/auth/callback` |
| Drive OAuth callback | `https://sangamdrive.aryasharma.in/api/accounts/google-callback` |
| Web health | `https://sangamdrive.aryasharma.in/api/health` |
| Upload service (Render) | `https://sangamdrive-upload-service.onrender.com` (or your Render hostname) |
| Upload health | `https://…onrender.com/health` |

---

## Order of operations (do this once)

1. Create prod Supabase → migrate DB  
2. Create prod Google OAuth client (URIs for the domain above)  
3. Generate `TOKEN_ENCRYPTION_KEY`  
4. Deploy **Render** upload service → copy its HTTPS URL  
5. Deploy **Vercel** web → set env (including upload URL)  
6. Attach custom domain + DNS  
7. Re-check Supabase / Google / CORS / `NEXT_PUBLIC_*` match the final domain  
8. Add Upstash REST URL + token on Vercel (same DB as local)  
9. Smoke + `docs/MANUAL_TEST_PASS.md` on production  

Render first, then Vercel — the web app needs `NEXT_PUBLIC_UPLOAD_SERVICE_URL`.

---

## 0. Generate secrets (once)

### Encryption key (must match Vercel **and** Render)

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Save the output as `TOKEN_ENCRYPTION_KEY`. **Do not** reuse your local/dev key.

### Checklist of values you will collect

| Secret / value | Where you get it |
|---|---|
| `TOKEN_ENCRYPTION_KEY` | Command above |
| Supabase URL + publishable key | Prod project → Settings → API |
| `DATABASE_URL` (pooled) | Settings → Database → Connection string (Transaction / pooler, port **6543**) |
| `DATABASE_URL` (direct, migrations only) | Same page → Direct (port **5432**, host `db.<ref>.supabase.co`) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google Cloud → Credentials → OAuth Web client |
| Upload service URL | Render dashboard after first deploy |
| `UPSTASH_REDIS_REST_URL` / `TOKEN` | Upstash DB `fancy-duckling-119568` → REST API → set on **Vercel** + `web/.env.local` only (never commit the token) |

**Never** put the Supabase **service role** key on Vercel or Render for this MVP. Apps use the anon/publishable key with `auth.getUser` only.

---

## 1. Production Supabase

1. Create a **new** project (e.g. `Sangam Drive Prod`) — not your local/dev project.
2. **Auth → URL configuration**
   - **Site URL:** `https://sangamdrive.aryasharma.in`
   - **Redirect URLs:**  
     `https://sangamdrive.aryasharma.in/auth/callback`
3. Optional: enable leaked-password protection.
4. Copy from **Settings → API**:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL` / `SUPABASE_URL`
   - Publishable (anon) key → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` / `SUPABASE_ANON_KEY`
5. From **Settings → Database**, copy:
   - **Pooled** URI (Transaction mode, port `6543`) → runtime `DATABASE_URL` on Vercel + Render  
   - **Direct** URI (port `5432`) → migrations only (step below)

### Apply Prisma migrations (direct URL)

Use the repo-pinned Prisma (v6). Prefer the **direct** connection for DDL:

```powershell
cd D:\GitHub\SangamDrive
$env:DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@db.YOUR_REF.supabase.co:5432/postgres"
npm exec -- prisma migrate deploy --schema=prisma/schema.prisma
```

Confirm the latest migration (including `access_mode` on `connected_accounts`) applied.

If you also enable **Supabase “Sign in with Google”** for platform login, configure that provider in this **prod** project with **no** Drive scopes (Drive connect uses the separate Google OAuth client below).

---

## 2. Production Google OAuth (Drive connect)

Create a **new** OAuth 2.0 **Web** client (do not reuse the localhost client).

**Authorized JavaScript origins**

```text
https://sangamdrive.aryasharma.in
```

**Authorized redirect URI**

```text
https://sangamdrive.aryasharma.in/api/accounts/google-callback
```

Enable the **Google Drive API** on the same Google Cloud project.

**OAuth consent screen**

| Field | Value |
|---|---|
| App name | SangamDrive |
| Homepage | `https://sangamdrive.aryasharma.in` |
| Privacy | `https://sangamdrive.aryasharma.in/privacy` |
| Terms | `https://sangamdrive.aryasharma.in/terms` |
| Support email | Same as `NEXT_PUBLIC_SUPPORT_EMAIL` |

Scopes used by the app:

| Mode | Scope | Notes |
|---|---|---|
| Folder-only (default) | `drive.file` | Prefer for public beta |
| Full Drive | `drive` | Restricted; verification / caps for public apps |

Move the consent screen out of **Testing** before a real beta — Testing refresh tokens expire after ~7 days.

---

## 3. Render — upload service

1. [Render](https://dashboard.render.com) → **New** → **Blueprint** → connect the GitHub repo → use `render.yaml`.  
   Or **Web Service** with:
   - **Root Directory:** `upload-service`
   - **Build / start / health:** as in `render.yaml` (`/health`)
   - **Plan:** Free (default in `render.yaml`). Service sleeps after idle; cold start ~30–60s — warm with `/health` or retry the first upload. Switch to Starter in the dashboard when you need always-on.
2. Set env vars (**Production**):

| Variable | Exact / example value |
|---|---|
| `NODE_ENV` | `production` (Blueprint sets this) |
| `PORT` | *(Render sets automatically — do not override)* |
| `CORS_ORIGIN` | `https://sangamdrive.aryasharma.in` *(no trailing slash)* |
| `DATABASE_URL` | Prod Postgres **pooled** URI |
| `SUPABASE_URL` | `https://YOUR_REF.supabase.co` |
| `SUPABASE_ANON_KEY` | Prod publishable / anon key |
| `TOKEN_ENCRYPTION_KEY` | Same base64 key as Vercel |
| `GOOGLE_CLIENT_ID` | Prod Drive OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Prod Drive OAuth client secret |
| `MAX_UPLOAD_BYTES` | Optional; default 5 GiB |

3. Deploy → open **`GET https://YOUR_SERVICE.onrender.com/health`** → expect `{ "status": "ok", ... }`.
4. Copy the service origin (no trailing slash) for Vercel as `NEXT_PUBLIC_UPLOAD_SERVICE_URL`.

Optional: attach a custom subdomain later (e.g. `upload.sangamdrive.aryasharma.in`) and update `NEXT_PUBLIC_UPLOAD_SERVICE_URL` + CORS if needed. CORS is the **browser origin** (the Vercel app), not the upload hostname.

---

## 4. Vercel — web app

1. [Vercel](https://vercel.com) → **Add New Project** → import the SangamDrive GitHub repo.
2. **Root Directory:** `web` (Important — monorepo).
3. Leave install/build as defined by `web/vercel.json` (Prisma generate from repo root).
4. **Environment Variables → Production** (and Preview only if you intentionally wire a staging stack):

### Required

| Variable | Value for this domain |
|---|---|
| `NEXT_PUBLIC_APP_URL` | `https://sangamdrive.aryasharma.in` |
| `NEXT_PUBLIC_UPLOAD_SERVICE_URL` | `https://YOUR_SERVICE.onrender.com` |
| `NEXT_PUBLIC_SUPABASE_URL` | Prod Supabase URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Prod publishable key |
| `DATABASE_URL` | Prod Postgres **pooled** URI |
| `TOKEN_ENCRYPTION_KEY` | Same as Render |
| `GOOGLE_CLIENT_ID` | Prod Drive OAuth client |
| `GOOGLE_CLIENT_SECRET` | Prod Drive OAuth secret |
| `GOOGLE_DRIVE_REDIRECT_URI` | `https://sangamdrive.aryasharma.in/api/accounts/google-callback` |

### Recommended

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Your support inbox (consent screen + `/contact`) |
| `UPSTASH_REDIS_REST_URL` | `https://fancy-duckling-119568.upstash.io` |
| `UPSTASH_REDIS_REST_TOKEN` | REST token from Upstash console (same as `web/.env.local`; **never commit**) |

### Optional

| Variable | Notes |
|---|---|
| `NEXT_PUBLIC_MAX_UPLOAD_BYTES` | Keep in sync with Render `MAX_UPLOAD_BYTES` if you override |

5. Deploy. Temporary `*.vercel.app` URL is fine until DNS is attached.

`NEXT_PUBLIC_APP_URL` is **fail-closed** in production. If login/OAuth redirects fail right after deploy, this variable is usually wrong or missing.

---

## 5. Custom domain — `sangamdrive.aryasharma.in`

### Vercel

1. Project → **Settings → Domains** → add `sangamdrive.aryasharma.in`.
2. Vercel shows the DNS record to create (usually a **CNAME** to `cname.vercel-dns.com`, or their current target).

### DNS (wherever `aryasharma.in` is hosted)

| Type | Name / host | Target |
|---|---|---|
| CNAME | `sangamdrive` | value shown in Vercel (often `cname.vercel-dns.com`) |

Wait for TLS + DNS to become **Valid** in Vercel.

### Re-point after the domain is live

Confirm these still match (update if you first deployed on `*.vercel.app`):

- Supabase Site URL + redirect  
- Google OAuth origins + redirect URI  
- Vercel `NEXT_PUBLIC_APP_URL` and `GOOGLE_DRIVE_REDIRECT_URI`  
- Render `CORS_ORIGIN`  
- Redeploy Vercel (and Render if CORS changed) after env edits  

---

## 6. Upstash Redis (Vercel rate limits)

Without Redis, connect/sync limits are **per serverless instance** (fine for tiny traffic; weak under scale).

**Chosen DB:** `fancy-duckling-119568`  
**REST URL:** `https://fancy-duckling-119568.upstash.io`

### Where it belongs

| Location | Needed? |
|---|---|
| `web/.env.local` (local Next.js) | Yes — already configured |
| Vercel Production env | Yes — add both vars, then **redeploy** |
| Vercel Preview env | Optional (only if Preview builds should share limits) |
| Render `upload-service` | **No** — single persistent process; in-memory limiter is correct |

### Steps for Vercel

1. Project → **Settings → Environment Variables**.  
2. Add:

```text
UPSTASH_REDIS_REST_URL=https://fancy-duckling-119568.upstash.io
UPSTASH_REDIS_REST_TOKEN=<paste REST token from Upstash console — same as web/.env.local>
```

3. Scope: **Production** (and Preview if desired).  
4. Redeploy — existing deployments do not pick up new env vars.  

### Verify

```powershell
curl.exe -s -H "Authorization: Bearer YOUR_TOKEN" https://fancy-duckling-119568.upstash.io/ping
```

Expect `{"result":"PONG"}`. After a few connect/sync calls, Upstash → Data Browser should show keys prefixed `sangamdrive:rl:`.

If Redis is down, the app falls back to in-memory limits rather than rejecting all traffic. Both URL **and** token must be set; either alone leaves the in-memory limiter active.

---

## 7. Env cheat sheet (copy/paste)

### Vercel (`web`)

```bash
NEXT_PUBLIC_APP_URL=https://sangamdrive.aryasharma.in
NEXT_PUBLIC_UPLOAD_SERVICE_URL=https://REPLACE.onrender.com
NEXT_PUBLIC_SUPABASE_URL=https://REPLACE.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=REPLACE
NEXT_PUBLIC_SUPPORT_EMAIL=you@example.com
DATABASE_URL=postgresql://...pooler...:6543/postgres
TOKEN_ENCRYPTION_KEY=REPLACE_BASE64_32_BYTES
GOOGLE_CLIENT_ID=REPLACE.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=REPLACE
GOOGLE_DRIVE_REDIRECT_URI=https://sangamdrive.aryasharma.in/api/accounts/google-callback
UPSTASH_REDIS_REST_URL=https://fancy-duckling-119568.upstash.io
UPSTASH_REDIS_REST_TOKEN=<from Upstash console / web/.env.local — do not commit>
```

### Render (`upload-service`)

```bash
CORS_ORIGIN=https://sangamdrive.aryasharma.in
DATABASE_URL=postgresql://...same pooled as Vercel...
SUPABASE_URL=https://REPLACE.supabase.co
SUPABASE_ANON_KEY=REPLACE
TOKEN_ENCRYPTION_KEY=REPLACE_SAME_AS_VERCEL
GOOGLE_CLIENT_ID=REPLACE.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=REPLACE
# No UPSTASH_* vars — not used by upload-service
```

### Must match across platforms

| Value | Vercel | Render | Local `web/.env.local` |
|---|---|---|---|
| `TOKEN_ENCRYPTION_KEY` | ✓ | ✓ same | ✓ same as services |
| Drive `GOOGLE_CLIENT_*` | ✓ | ✓ same | ✓ |
| Prod `DATABASE_URL` (pooled) | ✓ | ✓ same project | local may differ |
| Supabase project | publishable key | anon key (same key) | ✓ |
| Browser origin | `NEXT_PUBLIC_APP_URL` | `CORS_ORIGIN` (same origin string) | localhost in dev |
| `UPSTASH_REDIS_REST_*` | ✓ | — | ✓ same DB |

---

## 8. Monitoring (minimum)

1. Render health check on `/health` (Blueprint).  
2. Vercel deployment notifications.  
3. UptimeRobot / Better Stack — every 5 minutes:
   - `https://sangamdrive.aryasharma.in/api/health`
   - `https://YOUR_SERVICE.onrender.com/health`
4. Deliberately restart the upload service once and confirm an alert fires.

Never log tokens, passwords, or file bytes.

---

## 9. Post-deploy checklist

- [ ] `https://sangamdrive.aryasharma.in` loads over HTTPS  
- [ ] `GET …/api/health` and upload `…/health` return ok  
- [ ] Sign up / login (email; Google login if enabled)  
- [ ] Connect Drive — **folder-only** first  
- [ ] Optional: upgrade to full Drive + Sync  
- [ ] Upload → sync → list → preview → delete  
- [ ] Storage refresh on dashboard  
- [ ] Complete [`MANUAL_TEST_PASS.md`](./MANUAL_TEST_PASS.md) against **production**  
- [ ] Confirm prod `DATABASE_URL` ≠ local/dev  
- [ ] Confirm prod encryption key ≠ local/dev  
- [ ] Upstash set on Vercel (or accept per-instance limits)  
- [ ] If promoting full `drive` publicly: Google verification path / accept unverified caps  

---

## 10. Rollback

### Vercel

Deployments → last good → **⋯ → Promote to Production**. Confirm `NEXT_PUBLIC_*` still match the domain.

### Render

Events / Deploys → redeploy previous successful deploy → hit `/health`.

### Database

Forward-fix migrations only. Do not casually reverse schema. Rotating `TOKEN_ENCRYPTION_KEY` orphans stored refresh tokens — plan a re-encryption migration; never “emergency rotate.”

---

## 11. Secrets hygiene

- Never commit `.env` / `.env.local`  
- Dev ≠ prod for encryption key, Google client, and Supabase project  
- No service-role key in app env or `NEXT_PUBLIC_*`  
- Rotate Google client secret if it was ever pasted into chat or logs  
