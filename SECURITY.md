# Security Policy

## Supported versions

Security fixes are applied on the default branch (`main`). Self-hosters should stay current with `main` or tagged releases when available.

## Reporting a vulnerability

Please **do not** file a public GitHub issue for security problems that could leak:

- Session or Drive OAuth tokens
- Encryption keys
- Database credentials
- User file metadata at scale

Instead:

1. Use GitHub **Security → Advisories → Report a vulnerability** on [iaryasharma/SangamDrive](https://github.com/iaryasharma/SangamDrive), **or**
2. Contact the maintainer privately via the email listed on their GitHub profile

Include:

- Affected component (`web/`, `upload-service/`, Prisma/RLS, deploy)
- Steps to reproduce (minimal)
- Impact assessment
- Any suggested fix

We aim to acknowledge reports within **7 days**.

## Security model (summary)

| Concern | Approach |
| --- | --- |
| File bytes | Never stored on SangamDrive disks — streamed to Google Drive |
| Drive refresh tokens | Encrypted at rest (`TOKEN_ENCRYPTION_KEY`, AES-256-GCM) |
| Platform auth | Supabase Auth (cookies / JWT); APIs use session checks |
| Upload service | Bearer session validated via Supabase `auth.getUser`; CORS locked to `CORS_ORIGIN` |
| Secrets | Only in env / host dashboards — never in git |

## Hardening checklist for self-hosters

- [ ] Separate **dev** and **prod** Supabase projects, OAuth clients, and encryption keys
- [ ] Never put `SUPABASE_SERVICE_ROLE_KEY` in `NEXT_PUBLIC_*` or the browser
- [ ] Upload service uses **anon/publishable** key + user JWT only (no service role required)
- [ ] Set `NEXT_PUBLIC_APP_URL` and `CORS_ORIGIN` to the exact HTTPS origin (no trailing slash)
- [ ] Enable Supabase Auth [leaked password protection](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)
- [ ] Keep RLS enabled on app tables; server access is via Prisma/`DATABASE_URL`, not the anon key
- [ ] Rotate `TOKEN_ENCRYPTION_KEY` only with a planned re-encryption migration

## Known advisor notes

Supabase may report “RLS enabled, no policies” on app tables. That is intentional for MVP: PostgREST/anon cannot read rows; the Next.js and upload services use the database URL through Prisma with ownership checks in application code. Adding explicit deny/allow policies is welcome as a follow-up contribution.

## Thank you

Responsible disclosure keeps users’ Drives and accounts safe. We appreciate your help.
