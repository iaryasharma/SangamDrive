"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { SangamBrandLink } from "@/components/brand/sangam-logo";

const NAV_LINKS = [
  { href: "#problem", label: "Why" },
  { href: "#how-it-works", label: "Product" },
  { href: "#features", label: "Features" },
  { href: "#faq", label: "FAQ" },
] as const;

export function LandingHeader() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
        <SangamBrandLink
          markSize={28}
          wordmarkHeight={24}
          className="min-w-0 shrink [&_img:last-child]:max-w-[110px] sm:[&_img:last-child]:max-w-none"
          priority
        />

        <nav
          className="hidden items-center gap-1 md:flex md:gap-2"
          aria-label="Primary"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-2 text-[14px] leading-[1.4] font-medium text-text-muted transition-colors duration-150 hover:text-text-primary"
            >
              {link.label}
            </a>
          ))}
          <ThemeToggle />
          <Link
            href="/login"
            className="rounded-md px-3 py-2 text-[14px] leading-[1.4] font-medium text-text-primary"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="inline-flex h-11 items-center justify-center rounded-md bg-primary-500 px-5 text-[14px] leading-none font-semibold text-on-primary transition-colors duration-150 hover:bg-primary-600"
          >
            Sign up
          </Link>
        </nav>

        <div className="flex items-center gap-1 md:hidden">
          <ThemeToggle className="!size-9 shrink-0 !px-0" />
          <Link
            href="/signup"
            className="inline-flex h-9 items-center justify-center rounded-lg bg-primary-500 px-3 text-[13px] font-semibold text-on-primary"
          >
            Sign up
          </Link>
          <button
            type="button"
            className="inline-flex size-9 items-center justify-center rounded-lg text-text-primary transition-colors hover:bg-surface"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? (
              <X className="size-5" aria-hidden />
            ) : (
              <Menu className="size-5" aria-hidden />
            )}
          </button>
        </div>
      </div>

      {open ? (
        <div
          id="mobile-nav"
          className="border-t border-border bg-background md:hidden"
        >
          <nav
            className="mx-auto flex max-w-[1280px] flex-col gap-0.5 px-4 py-3"
            aria-label="Mobile"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-xl px-3 py-3 text-[15px] font-medium text-text-secondary transition-colors hover:bg-surface hover:text-text-primary"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <Link
              href="/login"
              className="mt-1 rounded-xl px-3 py-3 text-[15px] font-medium text-text-primary hover:bg-surface"
              onClick={() => setOpen(false)}
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="mt-2 inline-flex h-11 items-center justify-center rounded-xl bg-primary-500 text-[14px] font-semibold text-on-primary"
              onClick={() => setOpen(false)}
            >
              Create account
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
