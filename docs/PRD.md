# PRD.md — SangamDrive
Project Requirements Document

---

## 1. Project Overview

SangamDrive is a web application that unifies multiple Google Drive accounts into a single dashboard. A user logs into SangamDrive once with one account, then connects any number of their personal Google accounts to it. From that point on, they see one combined storage total, one file list, and one place to upload, preview, and delete files — regardless of which underlying Google account a given file actually lives in.

The name "Sangam" (संगम) means "confluence" — the meeting point of multiple rivers into one. That is the product in one word: many separate Drive accounts, flowing into one experience.

SangamDrive does not store user files. Files always live in the user's own Google Drive accounts. SangamDrive stores only metadata (which file is in which account, size, name, virtual folder) and encrypted access tokens needed to act on those accounts on the user's behalf.

## 2. Problem Statement

Google Drive gives every account 15GB free. People who need more free storage — students, freelancers, small teams, hobbyist archivists — commonly create multiple free Google accounts rather than pay for extra storage. But Google gives no way to use those accounts together: it's constant switching between tabs, logins, and "which account did I put that file in again?"

There is commercial precedent (e.g. MultCloud) for multi-cloud unification, confirming real demand — but no simple, self-hostable-feeling, Google-only version optimized for the "stitch together my own free accounts" use case exists as a clean, modern product.

## 3. Goals and Objectives

- Let a user manage N Google Drive accounts as if they were one drive.
- Provide a Google Drive gateway experience: multi-account dashboard, uploads into a dedicated Drive folder, sync, virtual folders, and smart upload routing — on SangamDrive’s stack (Next.js + Supabase + streaming upload service).
- Ship a working, trustworthy core loop (connect → view → upload → delete) before any advanced features.
- Never touch, store, or transmit a user's files insecurely; never store anything in plaintext that shouldn't be.

## 4. Target Users / Personas

**Persona 1 — "Multi-Account Maya"**
Freelance video editor/student with 3–4 free Google accounts already in use for storage. Technically comfortable, wants less tab-switching, not more complexity.

**Persona 2 — "Small Team Sam"**
Runs a small side project or club with a couple of shared Google accounts used as informal cloud storage. Wants a shared, presentable place to manage files without giving everyone every account's password.

**Persona 3 — "Archivist Alex"**
Hoards backups (photos, project files, footage) across many free accounts opportunistically, and currently just... loses track of what's where. Wants one search/browse experience above all else.

Common thread: none of these users want to pay for storage upgrades; all are willing to trade a few minutes of setup (connecting accounts) for a permanently simpler daily experience.

## 5. User Pain Points

- Constantly logging in/out of multiple Google accounts to check space or find a file.
- No single view of "how much free space do I actually have left, total, across everything."
- Manually deciding which account to upload a big file to, based on remembering who's nearly full.
- Anxiety about where a specific file actually is when it's needed later.
- Wanting a single gateway without juggling multiple Drive tabs — while still keeping file bytes on Google.

## 6. Core Features (MVP)

1. **Account creation & secure login** to SangamDrive itself (independent of Google).
2. **Connect a Google Drive account** via OAuth (full `drive` scope), repeatable for multiple accounts. Creates/uses a root `SangamDrive` folder on that Drive.
3. **Disconnect a Google account** from SangamDrive.
4. **Unified dashboard**: total storage used/available, summed across all connected accounts.
5. **Unified file list**: every gateway file from every connected account in one list, each internally tagged with its true source account (not necessarily shown prominently to the user).
6. **Upload a file**: user either picks a target account manually, or the system defaults to whichever connected account has the most free space. Files land in the account’s `SangamDrive` folder.
7. **Sync from Drive**: pull files from each account’s `SangamDrive` folder into the dashboard metadata.
8. **Virtual folders**: organize files across accounts in the UI without moving bytes on Google.
9. **Preview/open a file** regardless of which account it lives in.
10. **Delete a file** from the SangamDrive UI — deletes the real file in the real Google account, not just the local record.

## 7. Secondary Features (Post-MVP, Roadmap)

- Automatic splitting of one large batch/folder upload across multiple accounts by available space.
- Optional TOTP-based 2FA for SangamDrive login.
- Search across all connected accounts.
- Per-account nicknames/labels and color tags in the UI.
- Usage trends over time (storage growth chart).

## 8. Functional Requirements

- FR1: Users must be able to register and log in with email + password.
- FR2: Users must be able to log in with "Continue with Google" as an alternative to email/password (this is a separate concern from connecting a Drive account for storage — see Architecture doc).
- FR3: System must support connecting 1..N Google accounts per SangamDrive user.
- FR4: System requests Google `drive` scope so it can own a root `SangamDrive` folder and sync files users place there. Public Google verification / security assessment may be required later — accepted for gateway features.
- FR5: System must refresh expired Google access tokens automatically using stored refresh tokens.
- FR6: System must aggregate and display total/used/free storage across all connected accounts.
- FR7: System must list files across all accounts in one unified, paginated view.
- FR8: System must support uploading files of at least up to a few GB via a streaming path (not buffered fully in server memory).
- FR9: System must support manual account selection at upload time, and a "most free space" automatic default.
- FR10: System must support deleting a file, propagating the delete to the real Google Drive account, and removing the local record only after Google confirms deletion.
- FR11: System must support disconnecting a Google account, revoking the stored token, and clearly communicating that the account's files remain in Google Drive (SangamDrive never deletes files on disconnect).
- FR12: All actions must be scoped to the authenticated SangamDrive user only — no cross-user data access.
- FR13: SangamDrive platform sessions must persist across browser restarts via Supabase cookie persistence and automatic access-token refresh, so the user does not have to re-login for normal ongoing use. Explicit logout (or password change / session revocation) ends the session.
- FR14: Connected Google Drive accounts must survive SangamDrive login/logout and session refresh. Drive reconnect is required only when a stored refresh token can no longer be used (revoked, permanently invalid) — never merely because the platform session was renewed or the user signed in again.

## 9. Non-Functional Requirements

- **Security**: tokens and passwords encrypted/hashed at rest; all traffic over HTTPS in production; no file ever persisted to the app's own disk/database, only streamed through.
- **Reliability**: an upload failure partway through must not silently corrupt local records — the local file record should only be created after Google confirms the upload succeeded.
- **Performance**: dashboard storage totals should feel near-instant (cached, not live-querying Google on every page load); explicit "refresh" affordance instead.
- **Scalability**: architecture should support a user connecting at least 10 accounts without redesign.
- **Usability**: the multi-account nature of the product should be invisible by default — a new user should be able to upload a file within 2 minutes of finishing their first Google connection, without needing to understand where it's going.
- **Session persistence**: platform login feels effectively continuous (persist + auto-refresh). Short-lived JWTs may rotate under the hood; that must be invisible. This is not "infinite session with no revocation path" — logout and security-sensitive account actions still invalidate the session. Supabase session timebox / inactivity timeout stay unset (or deliberately very long) for MVP unless a stronger security policy is decided later.
- **Portability**: staying within a single cloud provider family per layer (Vercel/Supabase/Render) should not create hard lock-in — Postgres and Prisma keep the data layer portable.

## 10. User Stories

- As a new user, I can sign up with email and password so I can start using SangamDrive.
- As a returning user, I can log in with Google so I don't have to remember another password.
- As a user, I can click "Connect Google Account" and approve access on Google's own screen, so I never have to share my Google password with SangamDrive.
- As a user with 3 connected accounts, I can see one combined "12GB of 45GB used" number instead of checking three separate accounts.
- As a user, I can upload a large video file and not have to think about which account it lands in, unless I want to choose manually.
- As a user, I can delete a file from the SangamDrive dashboard and trust that it's actually gone from Google Drive too.
- As a user, I can disconnect an account I no longer want managed by SangamDrive, without losing any files.
- As a returning user, I stay signed in across browser restarts so I do not have to log in again for normal use.
- As a user who logs out and back in, I still see all previously connected Google Drive accounts without reconnecting them.

## 11. Success Metrics

- % of new signups that successfully connect at least one Google account within their first session.
- % of connected-account users who connect a second account within 7 days (validates the "unify multiple" value prop, not just "OAuth login").
- Upload success rate (completed / attempted) — should be near 100% given the streaming architecture.
- Delete confirmation accuracy — local record removal must match actual Google Drive state; zero tolerance for drift.
- Median time from "account connected" to "first successful upload."

## 12. MVP Scope

Everything in Section 6 (Core Features), built in the order defined in `PHASES.md`, using only the tech stack defined in `ARCHITECTURE.md`. Single Google-provider only. No batch-splitting. No 2FA at launch (flagged as an open decision, default: ship without it, add later).

## 13. Future Roadmap

1. Automatic multi-account batch upload splitting.
2. Optional 2FA.
3. Cross-account virtual folders and tagging.
4. Full-text/file-name search across accounts.
5. Support for a second storage provider (e.g., Dropbox) once the Google-only version is proven — explicitly out of scope until then.
6. Sharing: generate a SangamDrive-hosted share link that resolves to the correct underlying Google file.

## 14. Assumptions

- Users already have or are willing to create multiple free Google accounts.
- Users are comfortable with the concept of a middleman app requesting Drive permissions.
- Full `drive` scope is required for the gateway folder + sync model; Google may require verification for public apps.
- Render's persistent Express service is an acceptable/affordable place to run the streaming upload path indefinitely.

## 15. Constraints

- Drive connect OAuth uses full `drive` scope for gateway folder management and sync. Do not expand to unrelated Google APIs (Gmail, Calendar, etc.).
- Vercel serverless functions cap request bodies at 4.5MB — all large-file traffic must bypass Vercel and go through the dedicated Render upload service.
- No budget assumption is defined here for third-party costs (Render always-on dyno, Supabase tier, etc.) — flagged as an open question for whoever owns hosting budget.
- MVP is Google Drive only — no S3 or other storage backends.

## 16. Out-of-Scope Features (MVP)

- Non-Google storage providers.
- Moving/copying files between connected accounts.
- Automatic batch-splitting of large uploads.
- Team/multi-user shared accounts (SangamDrive login is single-user per account for MVP).
- Mobile native apps (responsive web only).
- Billing/payments (product is free-tier-stacking by nature; no monetization defined in MVP).

---

*This document is the source of truth for product scope. Any feature addition or removal must be reflected here before implementation begins. See `ARCHITECTURE.md`, `RULES.md`, `PHASES.md`, and `DESIGN.md` for how this gets built.*
