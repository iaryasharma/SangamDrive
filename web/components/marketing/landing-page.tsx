import type { ComponentType } from "react";
import Link from "next/link";
import {
  Check,
  FolderSync,
  Lock,
  ShieldCheck,
  Trash2,
  UploadCloud,
  Users,
  X,
} from "lucide-react";
import { GoogleDriveIcon } from "@/components/icons/brand";
import { LandingFaq } from "@/components/marketing/landing-faq";
import { LandingHeader } from "@/components/marketing/landing-header";
import { LandingHero } from "@/components/marketing/landing-hero";
import { LandingSmoothScroll } from "@/components/marketing/landing-smooth-scroll";
import { SiteFooter } from "@/components/marketing/site-footer";

type FeatureIcon = ComponentType<{ className?: string; size?: number }>;

type FeatureTone =
  | "pink"
  | "teal"
  | "lavender"
  | "peach"
  | "ochre"
  | "cream";

const TONE_CLASS: Record<
  FeatureTone,
  { card: string; title: string; body: string; icon: string }
> = {
  pink: {
    card: "bg-brand-pink",
    title: "text-on-dark",
    body: "text-on-dark/85",
    icon: "text-on-dark",
  },
  teal: {
    card: "bg-brand-teal",
    title: "text-on-dark",
    body: "text-on-dark/85",
    icon: "text-on-dark",
  },
  lavender: {
    card: "bg-brand-lavender",
    title: "text-ink-on-light",
    body: "text-ink-on-light-muted",
    icon: "text-ink-on-light",
  },
  peach: {
    card: "bg-brand-peach",
    title: "text-ink-on-light",
    body: "text-ink-on-light-muted",
    icon: "text-ink-on-light",
  },
  ochre: {
    card: "bg-brand-ochre",
    title: "text-ink-on-light",
    body: "text-ink-on-light-muted",
    icon: "text-ink-on-light",
  },
  cream: {
    card: "border border-border bg-surface-card",
    title: "text-text-primary",
    body: "text-text-secondary",
    icon: "text-text-primary",
  },
};

const FEATURES: {
  tone: FeatureTone;
  icon: FeatureIcon;
  title: string;
  body: string;
  brandIcon?: boolean;
}[] = [
  {
    tone: "pink",
    icon: GoogleDriveIcon,
    brandIcon: true,
    title: "Connect every free Drive",
    body: "Link the Google accounts you already stack for storage. One dashboard — no tab switching.",
  },
  {
    tone: "teal",
    icon: ShieldCheck,
    title: "Bytes stay on Google",
    body: "We show your Drive in one place, but file contents are never stored on SangamDrive servers — only metadata and encrypted tokens.",
  },
  {
    tone: "lavender",
    icon: FolderSync,
    title: "One unified list",
    body: "Browse My Drive and Shared with me across accounts in a single view. Sync pulls the picture; Google keeps the files.",
  },
  {
    tone: "peach",
    icon: UploadCloud,
    title: "Smart upload target",
    body: "Pick an account or default to most free space. Bytes stream straight to Google — never rest on our disks.",
  },
  {
    tone: "ochre",
    icon: Trash2,
    title: "Deletes for real",
    body: "Confirm with Google Drive first, then drop the local metadata. No silent drift.",
  },
  {
    tone: "cream",
    icon: Lock,
    title: "Tokens stay locked",
    body: "Access and refresh tokens are encrypted at rest and never returned to the browser.",
  },
];

const STEPS = [
  {
    n: "01",
    title: "Connect",
    body: "Approve Google Drive access on each account you want managed. We need this so your full Drive can appear in one dashboard.",
    showDrive: true,
  },
  {
    n: "02",
    title: "Unify",
    body: "See combined storage and one file list across accounts. You stop asking “which account was that in?”",
    showDrive: false,
  },
  {
    n: "03",
    title: "Manage",
    body: "Upload, preview, delete. File bytes always live in your Google accounts — SangamDrive never keeps a copy on our servers.",
    showDrive: true,
  },
] as const;

const PERSONAS = [
  {
    title: "Multi-account Maya",
    body: "Freelance editor with 3–4 free Drives. Wants less tab-switching, not another complex tool.",
  },
  {
    title: "Small Team Sam",
    body: "Club or side project sharing a couple of Google accounts as informal cloud storage.",
  },
  {
    title: "Archivist Alex",
    body: "Hoards backups across free accounts and just needs one place to find things again.",
  },
] as const;

const NOT_US = [
  "We don’t store your file contents on our servers",
  "We don’t ask for your Google password — only OAuth consent",
  "We don’t delete Google files when you disconnect",
  "We don’t mix platform login with Drive OAuth",
] as const;

const FAQ = [
  {
    q: "Does SangamDrive see my existing Drive files?",
    a: "Yes — after you connect and sync, we show your Drive (including My Drive / Shared with me) in one dashboard so you can find things across accounts. What we keep on our side is metadata (names, sizes, folders, IDs) plus encrypted tokens — not your file bytes.",
  },
  {
    q: "Do you store my files on SangamDrive servers?",
    a: "No. Uploads stream through to Google Drive. Previews and downloads are fetched from Google on demand. File contents are never kept as a SangamDrive-hosted copy.",
  },
  {
    q: "Where do uploaded files go?",
    a: "Straight into the Google account you choose (or the one with the most free space). Bytes stream through our upload service and never rest on our disks.",
  },
  {
    q: "What happens if I log out?",
    a: "Your SangamDrive session ends. Connected Drive accounts stay linked to your user — signing back in does not mean reconnecting every Drive.",
  },
  {
    q: "Is this a replacement for Google Drive?",
    a: "No. It’s a confluence layer on top of the free accounts you already have. Google remains the source of truth for your files.",
  },
] as const;

export function LandingPage() {
  return (
    <LandingSmoothScroll>
      <div className="flex min-h-full flex-col bg-background">
        <LandingHeader />
        <main className="flex-1">
          <LandingHero />

        <section
          id="problem"
          className="bg-background"
          aria-labelledby="problem-heading"
        >
          <div className="mx-auto max-w-[1280px] px-4 py-24 sm:px-6">
            <p className="text-[12px] leading-[1.4] font-semibold tracking-[1.5px] text-text-muted uppercase">
              The problem
            </p>
            <h2
              id="problem-heading"
              className="mt-4 max-w-3xl text-display-lg text-balance"
            >
              Free storage is easy. Using it together is not.
            </h2>
            <div className="mt-12 grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-border bg-surface-card p-8">
                <p className="text-[13px] font-semibold tracking-[1px] text-brand-coral uppercase">
                  Before
                </p>
                <ul className="mt-4 flex flex-col gap-3 text-[16px] leading-[1.55] text-text-secondary">
                  <li className="flex gap-3">
                    <X className="mt-1 size-4 shrink-0 text-brand-coral" aria-hidden />
                    Constantly logging in and out of Google accounts
                  </li>
                  <li className="flex gap-3">
                    <X className="mt-1 size-4 shrink-0 text-brand-coral" aria-hidden />
                    No single view of total free space left
                  </li>
                  <li className="flex gap-3">
                    <X className="mt-1 size-4 shrink-0 text-brand-coral" aria-hidden />
                    Guessing which account holds the file you need
                  </li>
                </ul>
              </div>
              <div className="rounded-xl border border-border bg-surface-card p-8">
                <p className="text-[13px] font-semibold tracking-[1px] text-success-500 uppercase">
                  After SangamDrive
                </p>
                <ul className="mt-4 flex flex-col gap-3 text-[16px] leading-[1.55] text-text-secondary">
                  <li className="flex gap-3">
                    <Check className="mt-1 size-4 shrink-0 text-success-500" aria-hidden />
                    One login for SangamDrive, many Drives underneath
                  </li>
                  <li className="flex gap-3">
                    <Check className="mt-1 size-4 shrink-0 text-success-500" aria-hidden />
                    Combined used / free totals at a glance
                  </li>
                  <li className="flex gap-3">
                    <Check className="mt-1 size-4 shrink-0 text-success-500" aria-hidden />
                    Upload once — pick an account or auto most-free-space
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section
          id="how-it-works"
          className="mx-auto max-w-[1280px] scroll-mt-20 px-4 py-24 sm:px-6"
        >
          <p className="text-[12px] leading-[1.4] font-semibold tracking-[1.5px] text-text-muted uppercase">
            How it works
          </p>
          <h2 className="mt-4 max-w-3xl text-display-lg text-balance">
            A valet for free Drive space
          </h2>
          <p className="mt-4 max-w-2xl text-[16px] leading-[1.55] text-text-secondary">
            You keep the keys to Google. SangamDrive parks files where there is
            room — then lets you find them again without guessing which account.
          </p>
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {STEPS.map((step) => (
              <li
                key={step.n}
                className="rounded-lg border border-border bg-surface-card p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[13px] leading-[1.4] font-medium text-text-muted">
                    {step.n}
                  </p>
                  {step.showDrive ? (
                    <GoogleDriveIcon size={20} aria-hidden />
                  ) : null}
                </div>
                <h3 className="mt-3 text-[24px] leading-[1.3] font-semibold tracking-[-0.02em] text-text-primary">
                  {step.title}
                </h3>
                <p className="mt-2 text-[16px] leading-[1.55] text-text-secondary">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section
          id="features"
          className="scroll-mt-20 bg-background"
          aria-labelledby="features-heading"
        >
          <div className="mx-auto max-w-[1280px] px-4 py-24 sm:px-6">
            <p className="text-[12px] leading-[1.4] font-semibold tracking-[1.5px] text-text-muted uppercase">
              Features
            </p>
            <h2
              id="features-heading"
              className="mt-4 max-w-3xl text-display-lg text-balance"
            >
              Built for the multi-account mess
            </h2>
            <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                const tone = TONE_CLASS[feature.tone];
                return (
                  <li
                    key={feature.title}
                    className={`flex flex-col gap-4 rounded-xl p-8 ${tone.card}`}
                  >
                    {feature.brandIcon ? (
                      <GoogleDriveIcon size={24} aria-hidden />
                    ) : (
                      <Icon className={`size-6 ${tone.icon}`} aria-hidden />
                    )}
                    <h3
                      className={`text-[18px] leading-[1.4] font-semibold ${tone.title}`}
                    >
                      {feature.title}
                    </h3>
                    <p className={`text-[16px] leading-[1.55] ${tone.body}`}>
                      {feature.body}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section
          id="who"
          className="mx-auto max-w-[1280px] scroll-mt-20 px-4 py-24 sm:px-6"
          aria-labelledby="who-heading"
        >
          <div className="flex items-start gap-3">
            <Users className="mt-1 size-6 text-text-muted" aria-hidden />
            <div>
              <p className="text-[12px] leading-[1.4] font-semibold tracking-[1.5px] text-text-muted uppercase">
                Who it&apos;s for
              </p>
              <h2
                id="who-heading"
                className="mt-4 max-w-3xl text-display-lg text-balance"
              >
                If you already juggle free Google accounts, this is for you
              </h2>
            </div>
          </div>
          <ul className="mt-12 grid gap-6 md:grid-cols-3">
            {PERSONAS.map((persona) => (
              <li
                key={persona.title}
                className="rounded-xl border border-border bg-surface-card p-8"
              >
                <h3 className="text-[18px] leading-[1.4] font-semibold text-text-primary">
                  {persona.title}
                </h3>
                <p className="mt-3 text-[16px] leading-[1.55] text-text-secondary">
                  {persona.body}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section
          id="trust"
          className="bg-background"
          aria-labelledby="trust-heading"
        >
          <div className="mx-auto max-w-[1280px] px-4 py-24 sm:px-6">
            <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
              <div>
                <p className="text-[12px] leading-[1.4] font-semibold tracking-[1.5px] text-text-muted uppercase">
                  Trust
                </p>
                <h2
                  id="trust-heading"
                  className="mt-4 text-display-md text-balance"
                >
                  See everything. Store nothing.
                </h2>
                <p className="mt-4 text-[16px] leading-[1.55] text-text-secondary">
                  Connecting Drive lets SangamDrive show your files and folders
                  across accounts in one place. Your documents, photos, and
                  videos stay in Google — we only keep the metadata needed for
                  the dashboard, plus encrypted tokens so we can act on your
                  behalf. Platform login and Drive OAuth stay separate on
                  purpose. Disconnect stops management; it does not wipe your
                  Google Drive.
                </p>
                <ul className="mt-8 flex flex-col gap-3">
                  {NOT_US.map((item) => (
                    <li
                      key={item}
                      className="flex gap-3 text-[15px] leading-[1.55] text-text-secondary"
                    >
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-success-500"
                        aria-hidden
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-brand-teal p-8 text-on-dark sm:p-10">
                <h3 className="text-display-sm text-on-dark">
                  Turn scattered free space into one calm dashboard
                </h3>
                <p className="mt-3 text-[16px] leading-[1.55] text-on-dark/85">
                  Create a SangamDrive account in a minute. Connect Drive when
                  you are ready — signup never requires Drive scopes.
                </p>
                <Link
                  href="/signup"
                  className="mt-6 inline-flex h-11 items-center justify-center rounded-md bg-[var(--sd-on-dark)] px-5 text-[14px] leading-none font-semibold text-ink-on-light transition-colors duration-150 hover:bg-surface-card hover:text-text-primary"
                >
                  Try free
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section
          id="faq"
          className="mx-auto max-w-[1280px] scroll-mt-20 px-4 py-24 sm:px-6"
          aria-labelledby="faq-heading"
        >
          <p className="text-[12px] leading-[1.4] font-semibold tracking-[1.5px] text-text-muted uppercase">
            FAQ
          </p>
          <h2 id="faq-heading" className="mt-4 max-w-2xl text-display-lg text-balance">
            Common questions
          </h2>
          <LandingFaq items={FAQ} />
        </section>

        <section className="bg-background">
          <div className="mx-auto max-w-[1280px] px-4 py-24 sm:px-6">
            <div className="rounded-xl border border-border bg-surface-card px-8 py-14 text-center sm:px-16">
              <h2 className="text-display-md text-balance">
                Ready to bring your Drives together?
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-[16px] leading-[1.55] text-text-secondary">
                Sign up for SangamDrive, then connect your first Google account
                when you are ready.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link
                  href="/signup"
                  className="inline-flex h-11 items-center justify-center rounded-md bg-primary-500 px-5 text-[14px] leading-none font-semibold text-on-primary transition-colors duration-150 hover:bg-primary-600"
                >
                  Sign up free
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-11 items-center justify-center rounded-md border border-border bg-background px-5 text-[14px] leading-none font-semibold text-text-primary transition-colors duration-150 hover:bg-surface"
                >
                  Log in
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter showLandingAnchors />
      </div>
    </LandingSmoothScroll>
  );
}
