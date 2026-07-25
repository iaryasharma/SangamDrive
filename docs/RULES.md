# RULES.md — SangamDrive

This document defines the coding standards, approved tooling, and hard boundaries for anyone — human or AI agent — implementing SangamDrive. It is enforced alongside `PRD.md` (what to build) and `ARCHITECTURE.md` (how it's structured). If a task requires violating this document, stop and raise it — don't quietly work around it.

---

## 1. Coding Rules

- **Follow the architecture, don't improvise it.** Every file goes where `ARCHITECTURE.md` says it goes. If a new file doesn't obviously fit an existing folder, that's a signal to pause and ask, not to invent a new top-level folder.
- **DRY, but not prematurely.** Two occurrences of similar code is not yet a pattern; three is. Don't abstract a shared helper after the first duplication — wait until the shape is actually proven.
- **SOLID where it earns its keep**, especially single-responsibility for API route handlers and Prisma-calling functions — a route handler should orchestrate, not contain business logic inline.
- **KISS.** The simplest implementation that satisfies the PRD requirement wins. No speculative flexibility for features not in `PRD.md` or `PHASES.md`.
- **Avoid overengineering.** No abstract factories, no plugin systems, no generic "framework within the framework" for a product with one storage provider and one ORM. Build for the MVP that exists, not a hypothetical future one.
- **Small, reusable components.** A component doing more than one clear job should be split. `components/ui/` primitives must stay dumb (no data fetching, no business logic).
- **Type-safe code only.** No `any`. No `@ts-ignore` without a comment explaining exactly why and a linked follow-up. Every API route has typed request/response shapes; every Prisma model has a corresponding type used at the boundary, not re-declared by hand.
- **No hardcoded values.** No literal URLs, bucket/scope names, magic file-size limits, or account IDs in component/route code — these live in `lib/` constants or environment variables.
- **Naming conventions:** `PascalCase` for components and types, `camelCase` for functions/variables, `kebab-case` for file names outside of component files, route folders match their URL segment exactly.
- **Modular folder structure.** Follow `features/` for logic, `components/` for presentation, exactly as defined in `ARCHITECTURE.md` — don't collapse the two.

---

## 2. UI Rules

- **Component library / primitives:** All UI primitives (buttons, inputs, dialogs, dropdowns, toasts, tables) live in `components/ui/` and are built once, then reused everywhere. Do not hand-roll a one-off button style inside a feature component.
- **Design system:** Follow `DESIGN.md` exactly for color tokens, spacing, typography, and radii. No inline arbitrary hex colors, no ad-hoc spacing values outside the defined scale.
- **Styling:** Tailwind CSS utility classes only, applied via the design tokens defined in `DESIGN.md`. No separate CSS-in-JS system, no plain `.css` files for component-level styling (global resets/tokens in `styles/` are the only exception).
- **Icons:** One icon library only (as specified in `DESIGN.md`) — never mix icon sets, never inline raw SVGs copied from random sources.
- **Animation:** Use the animation approach specified in `DESIGN.md` consistently; don't introduce a second animation library for a one-off transition.
- **Charts:** The storage-breakdown visualizations (`AccountBreakdownChart`, usage trends) use one charting library, chosen once and reused for every chart in the app.
- **No design invented mid-implementation.** If a screen needs a component that doesn't exist yet in `components/ui/`, build the primitive first, following `DESIGN.md` tokens — don't eyeball a visually-similar component from memory or a screenshot.

---

## 3. Allowed Libraries

Baseline approved for this stack (see `ARCHITECTURE.md` for the full rationale):

- **Framework/runtime:** Next.js (App Router), React, TypeScript, Node.js (Express service)
- **Styling:** Tailwind CSS
- **Data/ORM:** Prisma, `@prisma/client`
- **Auth/backend-as-a-service:** `@supabase/supabase-js`, `@supabase/ssr` (or the current officially supported Supabase SSR helper for Next.js)
- **Google integration:** `googleapis` (official Google API Node client) for Drive API + OAuth
- **Validation:** A single schema-validation library (e.g. Zod) for all API route input validation and form validation — used everywhere input crosses a trust boundary
- **Forms:** A single form-state library paired with the validation library above, used consistently across `/login`, `/signup`, `/settings`
- **Server-state fetching/caching:** A single query-cache library for client-side data fetching (per `ARCHITECTURE.md` §1.5) — chosen once, used for every remote-data hook in `features/`
- **File streaming (Express side):** Node's built-in `stream` APIs + `googleapis` resumable/streaming upload support — no third-party upload-proxy library that buffers to disk
- **Testing:** A single test runner + a single component-testing library (finalized in `PHASES.md` when the testing phase is reached)
- **Icons / Charts / Animation:** Exactly the libraries named in `DESIGN.md` — this rules file defers to `DESIGN.md` as the single source for these, so the same choice isn't made twice in two places

**Adding anything not on this list requires explicit approval before use** (see AI Boundaries, §7).

---

## 4. Forbidden Libraries

- Any library that stores files or persistent app state in **browser `localStorage`/`sessionStorage`** for anything security-sensitive (tokens, session data) — Supabase's supported cookie/session mechanism is the only allowed session storage.
- Any Drive/cloud-storage abstraction library that assumes **multiple providers** (e.g. generic "cloud storage adapter" packages) — SangamDrive is Google-only for MVP; using a multi-provider abstraction now is premature and adds untested surface area.
- Any library that **proxies uploads through an intermediate disk-backed buffer** (violates the "files never rest on our server" principle in `PRD.md`/original spec).
- Multiple UI component libraries used side by side (e.g. mixing two different unstyled-primitives libraries) — one primitive layer only.
- Multiple icon sets, multiple animation libraries, multiple charting libraries — see §2.
- Any password-hashing or crypto implementation written from scratch — use Supabase Auth's built-in handling for passwords, and a well-established, actively maintained encryption library for Drive token encryption (never a hand-rolled cipher).
- jQuery or any legacy DOM-manipulation library — no reason for it inside a React app.
- Any "AI SDK wrapper" or scaffolding-generator package that writes code into the repo on your behalf — code in this repo is written deliberately, not generated by a secondary tool at build time.

---

## 5. AI Code Quality Rules

The AI agent must actively avoid these patterns, not just avoid them when reminded:

- **No AI-generated code smell.** No filler comments like `// this function does X` restating the function name. No comment blocks that narrate obvious code.
- **No duplicate logic.** Before writing a new helper, check `lib/`, `utils/`, and the relevant `features/` folder for an existing one that already does this.
- **No massive components.** If a component file exceeds roughly 150–200 lines or handles more than one clear responsibility (e.g. both "renders the file table" and "manages upload dialog state"), split it.
- **No nested ternaries.** Use early returns, a lookup object, or a small `if`/`switch` instead.
- **No inline business logic inside JSX/route handlers.** Business logic (token refresh decisions, "which account has most free space," delete-confirmation-then-propagate flow) lives in `features/` or `lib/`, called from the component/route, not written inline where it's used.
- **No deep prop drilling.** More than 2–3 levels of passing a prop through components that don't use it directly is a signal to use a feature hook, context, or composition instead.
- **No unused code, no dead code.** Remove commented-out blocks, unused imports, and unused exported functions before considering a task complete.
- **No magic numbers.** File size limits, pagination page sizes, token expiry buffers — all named constants in `lib/constants.ts` or equivalent, not bare numbers in logic.
- **No anonymous functions where a reusable named function belongs.** One-line inline callbacks (e.g. `.map(x => x.id)`) are fine; multi-line business logic should be a named function, importable and testable on its own.
- **Clear, specific naming.** No `data`, `temp`, `handleClick2`, `newFile` — names should say what the thing is, matching the domain language used in `PRD.md` (`connectedAccount`, `unifiedFileList`, `storageSummary`, etc.).

---

## 6. Error Handling

- **API errors:** Every Next.js API route and every Express route returns a consistent shape: `{ error: { code: string, message: string } }` on failure, with an appropriate HTTP status. No route returns a raw stack trace or raw Google API error object to the client.
- **Validation errors:** All input validated with the approved schema-validation library at the boundary (API route entry, form submit) before any business logic runs. Validation failures return a 400 with field-level detail the frontend can map to form fields.
- **Authentication errors:** A missing/invalid Supabase session returns 401 and the frontend redirects to `/login` — this check happens in shared middleware/guard code, not re-implemented per route.
- **Authorization errors:** Any attempt to access a resource (file, connected account) not owned by the current session's user returns 404, not 403 — never reveal that a resource exists under a different user.
- **Empty states:** Every list view (`/files`, `/accounts`) has a designed empty state per `DESIGN.md`, not a blank screen or raw "no data" text.
- **Loading states:** Per `ARCHITECTURE.md` §1.7 — skeletons for lists, determinate progress for uploads, cached-with-refresh for storage totals. No unbounded spinners with no fallback.
- **Retry logic:** Transient Google API failures (rate limit, 5xx) are retried with backoff at the `lib/google/` layer, capped at a small fixed number of attempts, before surfacing an error to the user. Non-transient errors (revoked token, permission denied) are not retried — they surface immediately as a "reconnect required" state.
- **Logging:** Server-side errors are logged with enough context to debug (route, user id, error code) but **never log token values, password fields, or full file contents**, even in error paths.

---

## 7. Performance Rules

- **Lazy loading / dynamic imports** for anything not needed on first paint of a route — e.g. the upload dialog's heavier logic, chart libraries on the dashboard.
- **Memoization** used deliberately (expensive derived lists/aggregations), not reflexively wrapped around every component.
- **Image optimization:** Any user-facing images (landing page assets, avatars if added later) go through Next.js's built-in image optimization — no raw unoptimized `<img>` for anything sizeable.
- **Code splitting:** Route-level splitting is automatic via the App Router; avoid large shared client bundles by keeping feature-specific logic inside its own route/component tree.
- **Caching:** Server-state fetching library's cache is the source of truth for "is this data fresh" — don't build a second, parallel caching mechanism.
- **Pagination:** The unified file list is always paginated at the API layer (never "fetch all files across all accounts in one request") — required given the product's whole premise is potentially many accounts × many files.
- **Virtualization:** If the file list page size or account count in practice makes the rendered list long, virtualize the list rather than rendering every row — evaluate this once real data volume is known, don't pre-optimize before `PHASES.md` reaches that point.

---

## 8. Security Rules

- **Input sanitization:** All user input validated and sanitized at the API boundary — file names, virtual folder names, and any free-text field are treated as untrusted before storage or rendering.
- **XSS prevention:** Never render user-provided strings (file names, account labels) as raw HTML. Rely on React's default escaping; no `dangerouslySetInnerHTML` for user content.
- **CSRF protection:** Rely on Supabase's session cookie handling and same-site cookie defaults; state-changing API routes only accept the intended HTTP methods (no state changes via GET).
- **Authentication guards:** Every route under the `(app)` route group is guarded by middleware that checks for a valid Supabase session before rendering — this is centralized, not repeated per page.
- **Authorization checks:** Every Prisma query in every API route filters by the authenticated user's id at the query level (`where: { userId: session.user.id, ... }`), never by filtering results after an unscoped fetch.
- **Environment variable handling:** All secrets (Google client secret, token-encryption key, Supabase service role key, database URL) come from environment variables, set in Vercel/Render dashboards — never committed, never logged, never sent to the client. `.env.local` is git-ignored.
- **Secret management:** Google Drive access/refresh tokens are encrypted before being written to Postgres, and decrypted only in-memory, only when about to make a Drive API call — never returned to the client, never included in any API response body, ever.
- **Scope discipline:** Drive connect OAuth uses full `drive` scope (`DRIVE_SCOPE`) so the gateway can manage the root `SangamDrive` folder and sync it. Do not silently expand further (e.g. Gmail, Calendar). Platform "Continue with Google" login must still request no Drive scopes.

---

## 9. Accessibility Rules

- **Keyboard navigation:** Every interactive element (buttons, dialog triggers, file row actions) must be reachable and operable via keyboard alone; dialogs trap focus while open and return focus on close.
- **ARIA support:** Use semantic component primitives from `components/ui/` that already carry correct ARIA roles/attributes rather than adding ad-hoc `aria-*` props per usage.
- **Color contrast:** All text/background combinations meet at least WCAG AA contrast, per the palette defined in `DESIGN.md` — don't introduce a one-off lighter/darker shade that breaks this.
- **Semantic HTML:** Use actual `<button>`, `<table>`, `<nav>`, `<main>` elements appropriately — no `<div onClick>` standing in for a button.
- **Focus states:** Every focusable element has a visible focus indicator, styled per `DESIGN.md`, never removed via `outline: none` without a replacement.

---

## 10. AI Boundaries

The AI agent must:

- **Never invent APIs.** If a Google Drive API capability or Supabase Auth method is needed and its exact behavior isn't already confirmed, verify it before writing code that assumes it — don't guess a method signature or response shape.
- **Never create fake data models.** The Prisma schema in `prisma/schema.prisma` is the only source of truth for data shape — don't add ad-hoc fields or shadow types elsewhere that duplicate or diverge from it.
- **Never assume backend responses.** Frontend code must be written against the actual, defined API route response shape (documented at the route or in `types/`), not an assumed convenient shape.
- **Never modify unrelated files.** A task scoped to `/files` page work should not touch `/accounts` code, unless the task explicitly requires a shared change — and if it does, that shared change should be called out, not silently bundled in.
- **Never break the architecture.** No new top-level folders, no moving the streaming responsibility off Render, no collapsing the two auth flows (login vs. Drive connection) into one, without first updating `ARCHITECTURE.md` and getting explicit sign-off.
- **Never change design tokens** (colors, spacing scale, typography scale in `DESIGN.md`) as a side effect of building a feature — token changes are their own deliberate change.
- **Never install new libraries without approval.** If something outside §3 seems necessary, stop and propose it — name the library, what it replaces or adds, and why the existing approved set doesn't cover it — before adding it to `package.json`.
- **Never bypass validation.** Every API route input goes through the approved validation library, even for "trusted" internal calls between the two services.
- **Always explain architectural changes before making them.** Any change that affects `ARCHITECTURE.md`, the Prisma schema, the auth flow, or the upload flow gets a short explanation of what's changing and why, before the change is implemented — not discovered afterward in a diff.

---

*This document governs implementation quality and safety. Feature scope lives in `PRD.md`, structure lives in `ARCHITECTURE.md`, build order lives in `PHASES.md`, visual system lives in `DESIGN.md`, and ongoing state lives in `MEMORIES.md`.*
