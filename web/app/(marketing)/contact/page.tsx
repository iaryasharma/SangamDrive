import type { Metadata } from "next";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { SangamBrandLink } from "@/components/brand/sangam-logo";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact — SangamDrive",
  description: "Contact the SangamDrive maintainers for support or privacy questions.",
};

export default function ContactPage() {
  const email = SITE.supportEmail;

  return (
    <div className="flex min-h-full flex-col bg-background">
      <header className="sticky top-0 z-40 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6">
          <SangamBrandLink markSize={34} wordmarkHeight={30} priority />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/login"
              className="rounded-md px-3 py-2 text-[14px] font-medium text-text-primary"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="inline-flex h-10 items-center justify-center rounded-md bg-primary-500 px-4 text-[14px] font-semibold text-on-primary transition-colors hover:bg-primary-600"
            >
              Sign up
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="text-[12px] font-semibold tracking-[1.5px] text-text-muted uppercase">
            Contact
          </p>
          <h1 className="mt-3 text-display-md text-balance">Get in touch</h1>
          <p className="mt-4 text-[16px] leading-[1.55] text-text-secondary">
            Questions about the product, privacy, or security reports — reach us
            using the channels below.
          </p>

          <ul className="mt-10 flex flex-col gap-4">
            {email ? (
              <li className="rounded-xl border border-border bg-surface-card p-6">
                <p className="text-[12px] font-semibold tracking-[1px] text-text-muted uppercase">
                  Email
                </p>
                <a
                  href={`mailto:${email}`}
                  className="mt-2 inline-block text-[18px] font-semibold text-text-primary underline-offset-2 hover:underline"
                >
                  {email}
                </a>
                <p className="mt-2 text-[14px] text-text-secondary">
                  Best for privacy requests and private security reports.
                </p>
              </li>
            ) : (
              <li className="rounded-xl border border-border bg-surface-card p-6">
                <p className="text-[12px] font-semibold tracking-[1px] text-text-muted uppercase">
                  Email
                </p>
                <p className="mt-2 text-[15px] text-text-secondary">
                  Set <code className="text-text-primary">NEXT_PUBLIC_SUPPORT_EMAIL</code>{" "}
                  in your environment to show a public support address here (required
                  for Google OAuth consent screen).
                </p>
              </li>
            )}

            <li className="rounded-xl border border-border bg-surface-card p-6">
              <p className="text-[12px] font-semibold tracking-[1px] text-text-muted uppercase">
                GitHub Issues
              </p>
              <a
                href={SITE.githubIssues}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-[18px] font-semibold text-text-primary underline-offset-2 hover:underline"
              >
                Open an issue
              </a>
              <p className="mt-2 text-[14px] text-text-secondary">
                Bugs, feature ideas, and self-hosting questions.
              </p>
            </li>

            <li className="rounded-xl border border-border bg-surface-card p-6">
              <p className="text-[12px] font-semibold tracking-[1px] text-text-muted uppercase">
                Repository
              </p>
              <a
                href={SITE.github}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-[18px] font-semibold text-text-primary underline-offset-2 hover:underline"
              >
                {SITE.github.replace("https://", "")}
              </a>
            </li>
          </ul>

          <div className="mt-10 flex flex-wrap gap-4 text-[14px]">
            <Link href="/privacy" className="font-medium text-text-primary underline-offset-2 hover:underline">
              Privacy Policy
            </Link>
            <Link href="/terms" className="font-medium text-text-primary underline-offset-2 hover:underline">
              Terms of Service
            </Link>
            <Link href="/security" className="font-medium text-text-primary underline-offset-2 hover:underline">
              Security
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
