# DESIGN.md — SangamDrive

The complete visual design system. `RULES.md` requires every UI decision to trace back to this document — no invented colors, spacing, or component styling outside what's defined here.

**Reference:** Marketing UI is adapted from the Clay.com playful B2B system (cream canvas, saturated feature cards, rounded display type, warm-throughout footer). Product/dashboard chrome uses the same tokens with quieter surfaces so file lists stay readable.

---

## 1. Design Philosophy

SangamDrive handles something people are naturally a little nervous about — connecting access to their real Google accounts. The design earns trust through clarity, then delight through warmth.

- **Warm, not cool-gray SaaS** — cream canvas (`#fffaf0`) instead of sterile white or indigo dashboards.
- **Playful voltage on marketing** — saturated single-color feature cards + soft clay-like illustration shapes.
- **Calm inside the app** — same tokens, less card color noise; ink CTAs and hairline borders.
- **Accessible** — WCAG AA minimum; text-on-color rules for pink/teal (white) vs peach/lavender/ochre (ink).
- **Responsive** — full parity to mobile; feature grids collapse columns, not scale type into illegibility.

**Name thread:** “Sangam” (confluence) shows up as streams merging in hero illustration shapes and storage-summary geometry — never literal river clipart.

---

## 2. Theme

- **Light (default):** Clay cream canvas throughout, including footer (never a dark marketing footer).
- **Dark:** Warm cream-undertone floors (`#12100E` / `#1C1916` / `#252119`) — not cool teal-black. Cream CTAs with dark ink. Brand card fills stay saturated; cream cards use hairline borders for separation.
- Soft brand tints (lavender/peach/ochre/mint/teal) lift slightly in dark for contrast on warm charcoal.
- Hero art uses `--sd-hero-art-bg` / `--sd-hero-art-panel` so the confluence diagram tracks theme.
- **System** + explicit toggle (`sangamdrive-theme` in `localStorage`). Classes: `html.light` / `html.dark`.

---

## 3. Color Palette

Consume only via CSS variables → Tailwind tokens. Never raw hex in components.

### Brand & accent
| Token | Hex | Usage |
|---|---|---|
| `primary` / `primary-500` | `#0A0A0A` | Primary CTAs, display ink |
| `primary-600` | `#1A1A1A` | CTA hover |
| `on-primary` | `#FFFFFF` | Text on primary / on teal+pink cards |
| `brand-pink` | `#FF4D8B` | Feature card (outbound / connect energy) |
| `brand-teal` | `#1A3A3A` | Feature card (trust / featured) — white text |
| `brand-lavender` | `#B8A4ED` | Feature card (AI / unify) — ink text |
| `brand-peach` | `#FFB084` | Feature card (warmth / upload) — ink text |
| `brand-ochre` | `#E8B94A` | Feature card (storage / space) — ink text |
| `brand-mint` | `#A4D4C5` | Badges, illustration accents |
| `brand-coral` | `#FF6B5A` | Small highlights |

### Surfaces
| Token | Hex (Light) | Hex (Dark) | Usage |
|---|---|---|---|
| `background` / `canvas` | `#FFFAF0` | `#0A1A1A` | Page floor |
| `surface` / `surface-soft` | `#FAF5E8` | `#1A2A2A` | Footer, soft bands |
| `surface-card` | `#F5F0E0` | `#1A2A2A` | Cream cards, testimonials |
| `surface-strong` | `#EBE6D6` | `#243434` | Emphasized bands |
| `surface-raised` | `#FFFAF0` | `#1A2A2A` | Modals |
| `border` / `hairline` | `#E5E5E5` | `#2A3A3A` | Inputs, light cards |

### Text
| Token | Hex (Light) | Hex (Dark) | Usage |
|---|---|---|---|
| `text-primary` / `ink` | `#0A0A0A` | `#FFFAF0` | Headlines |
| `text-secondary` / `body` | `#3A3A3A` | `#C8C4B8` | Running text |
| `text-muted` | `#6A6A6A` | `#9A9A9A` | Meta |
| `text-disabled` | `#9A9A9A` | `#6A6A6A` | Disabled |

### Semantic
| Token | Hex | Usage |
|---|---|---|
| `success-500` | `#22C55E` | Success |
| `warning-500` | `#F59E0B` | Warning |
| `error-500` | `#EF4444` | Errors |

**Feature-card text rule:** pink + teal → `on-primary` (white). lavender + peach + ochre + cream → `ink`.

---

## 4. Typography

- **Display:** Inter weight **500** with negative letter-spacing (Plain Black substitute per Clay notes). Never weight 700 on display.
- **Body / UI / buttons:** Inter 400–600.
- Loaded via `next/font` as one family (`--font-inter`).

| Token | Size / LH | Weight | Tracking | Use |
|---|---|---|---|---|
| `display-xl` | 72px / 1.0 (mobile 36) | 500 | -2.5px | Landing h1 |
| `display-lg` | 56px / 1.05 (mobile 32) | 500 | -2px | Section heads |
| `display-md` | 40px / 1.1 | 500 | -1px | Sub-sections |
| `display-sm` | 32px / 1.15 | 500 | -0.5px | CTA band / card titles large |
| `title-lg` | 24px / 1.3 | 600 | -0.3px | Feature titles |
| `title-md` | 18px / 1.4 | 600 | 0 | Card titles |
| `body-md` | 16px / 1.55 | 400 | 0 | Running text |
| `body-sm` | 14px / 1.55 | 400 | 0 | UI, footer |
| `caption` | 13px / 1.4 | 500 | 0 | Badges |
| `button` | 14px / 1 | 600 | 0 | Buttons |
| `nav-link` | 14px / 1.4 | 500 | 0 | Nav |

---

## 5. Spacing

4px base: `4, 8, 12, 16, 24, 32, 48, 96` → Tailwind `1,2,3,4,6,8,12,24`.  
**Section rhythm:** `96px` (`spacing-24` / `py-24`) between major marketing bands.  
**Feature card padding:** `32px`. Content cards: `24px`.

---

## 6. Border Radius

| Token | Value | Use |
|---|---|---|
| `radius-xs` | 6px | Badges |
| `radius-sm` | 8px | Small controls |
| `radius-md` | 12px | Buttons, inputs |
| `radius-lg` | 16px | Content / testimonial cards |
| `radius-xl` | 24px | Saturated feature cards, hero illustration frame |
| `radius-full` | 9999px | Pills, avatars |

---

## 7. Elevation

Flat by default. Depth from **color contrast** (cream vs saturated cards), not heavy shadows. Soft hairline borders on inputs/cream cards. Rare faint shadow on hover only if needed.

---

## 8. Components (marketing + shared)

- **Buttons:** Primary = near-black fill, white label, h-11 (44px), `radius-md`, Inter 14/600. Secondary = cream + hairline. On-color = white fill + ink (over pink/teal cards). Ghost = text only.
- **Inputs:** Cream fill, hairline, `radius-md`, h-11, focus border → ink.
- **Feature cards:** Cycle pink → teal → lavender → peach → ochre → cream; never repeat the same brand color twice in a row. `radius-xl`, padding 32px.
- **Hero:** Cream band, ~7/5 split — copy left, illustration frame right (`surface-soft`, `radius-xl`). Soft clay-like shapes (CSS/SVG) stand in for commissioned 3D claymation until custom art exists.
- **Nav:** 64px, canvas background, sticky.
- **Footer:** `surface-soft` cream — **never dark** on marketing.
- **App shell:** Same tokens; prefer cream/hairline cards over saturated brand cards for data density.

---

## 9. Icons

**Lucide** line icons, 20px default / 16px compact. On cream: `text-muted`. On pink/teal cards: white/cream. On peach/lavender/ochre: ink.

---

## 10. Animations

CSS only. Landing: fade-up entrances, gentle illustration drift. 150ms micro / 250ms UI / ≤600ms marketing entrance. `prefers-reduced-motion` → instant.

---

## 11. Responsive

| Breakpoint | Behavior |
|---|---|
| `<768` | Hamburger-ready nav cluster; h1 36px; hero stacks; feature cards 1-up |
| `768–1024` | Feature cards 2-up |
| `≥1024` | Full nav; 3-up features; max width ~1280px |

---

## 12–16. Empty / loading / content

Empty states: icon + headline + one CTA (cream card, not saturated). Loading: cream shimmer skeletons. Copy tone stays calm and specific (see prior content guidelines) — playful visuals, not cutesy microcopy.

---

*Clay.com is a design **reference**, not a license to copy proprietary Plain Black or commissioned claymation assets. Substitutions (Inter 500 display, CSS/SVG clay shapes) are intentional and documented.*
