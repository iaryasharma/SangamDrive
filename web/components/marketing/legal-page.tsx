import type { ReactNode } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { SangamBrandLink } from "@/components/brand/sangam-logo";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SITE } from "@/lib/site";

type LegalSection = {
  id: string;
  title: string;
  body: ReactNode;
};

type LegalPageProps = {
  title: string;
  description: string;
  sections: LegalSection[];
};

export function LegalPage({ title, description, sections }: LegalPageProps) {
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
        <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="text-[12px] font-semibold tracking-[1.5px] text-text-muted uppercase">
            Legal
          </p>
          <h1 className="mt-3 text-display-md text-balance">{title}</h1>
          <p className="mt-4 text-[16px] leading-[1.55] text-text-secondary">
            {description}
          </p>
          <p className="mt-3 text-[13px] text-text-muted">
            Effective date: {SITE.legalEffectiveDate}
          </p>

          <nav
            className="mt-10 rounded-xl border border-border bg-surface-card/60 p-5"
            aria-label="On this page"
          >
            <p className="text-[12px] font-semibold tracking-[1px] text-text-muted uppercase">
              On this page
            </p>
            <ol className="mt-3 flex flex-col gap-2">
              {sections.map((section, i) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="text-[14px] text-text-secondary transition-colors hover:text-text-primary"
                  >
                    {i + 1}. {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="mt-12 flex flex-col gap-12">
            {sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-24"
              >
                <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-text-primary">
                  {section.title}
                </h2>
                <div className="mt-4 space-y-4 text-[15px] leading-[1.65] text-text-secondary [&_a]:font-medium [&_a]:text-text-primary [&_a]:underline [&_a]:underline-offset-2 [&_li]:mt-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
                  {section.body}
                </div>
              </section>
            ))}
          </div>

          <p className="mt-16 rounded-xl border border-border bg-surface-card/50 p-5 text-[13px] leading-[1.55] text-text-muted">
            This page is provided for transparency. It is not formal legal
            advice. If you need advice for your jurisdiction, consult a
            qualified professional. Questions? See{" "}
            <Link href="/contact">Contact</Link>.
          </p>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
