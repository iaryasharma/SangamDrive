"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { HeroUnificationDiagram } from "@/components/marketing/hero-unification-diagram";

const fade = (delay: number, reduce: boolean) =>
  reduce
    ? undefined
    : {
        initial: { opacity: 0, y: 18 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] as const },
      };

export function LandingHero() {
  const reduceMotion = useReducedMotion() ?? false;

  return (
    <section className="overflow-x-hidden bg-background">
      <div className="mx-auto grid max-w-[1280px] gap-10 px-4 py-12 sm:gap-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_1.15fr] lg:items-center lg:gap-14 lg:py-24">
        <div className="flex flex-col gap-5 sm:gap-6">
          <motion.p
            className="text-[11px] leading-[1.4] font-semibold tracking-[1.5px] text-text-muted uppercase sm:text-[12px]"
            {...fade(0, reduceMotion)}
          >
            Sangam · confluence
          </motion.p>
          <motion.h1
            className="text-display-xl text-balance"
            {...fade(0.08, reduceMotion)}
          >
            SangamDrive
          </motion.h1>
          <motion.p
            className="text-[22px] leading-[1.25] font-semibold tracking-[-0.03em] text-text-primary sm:text-[28px]"
            {...fade(0.1, reduceMotion)}
          >
            Many free Drives. One Sangam.
          </motion.p>
          <motion.p
            className="max-w-xl text-[15px] leading-[1.55] text-text-secondary sm:text-[18px]"
            {...fade(0.16, reduceMotion)}
          >
            SangamDrive is an app that unifies multiple Google Drive accounts
            into one dashboard — view total storage, browse files, upload,
            preview, and delete from a single place. File bytes never live on
            our servers; they stay in your Google Drive accounts.
          </motion.p>
          <motion.div
            className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:gap-3"
            {...fade(0.24, reduceMotion)}
          >
            <Link
              href="/signup"
              className="inline-flex h-11 w-full items-center justify-center rounded-md bg-primary-500 px-5 text-[14px] leading-none font-semibold text-on-primary transition-colors duration-150 hover:bg-primary-600 sm:w-auto"
            >
              Try free
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex h-11 w-full items-center justify-center rounded-md border border-border bg-background px-5 text-[14px] leading-none font-semibold text-text-primary transition-colors duration-150 hover:bg-surface-card sm:w-auto"
            >
              See how it works
            </a>
          </motion.div>
          <motion.dl
            className="mt-1 grid max-w-lg grid-cols-3 gap-2 border-t border-border pt-5 sm:mt-2 sm:gap-4 sm:pt-6"
            {...fade(0.32, reduceMotion)}
          >
            <div>
              <dt className="text-[11px] leading-[1.35] text-text-muted sm:text-[12px] sm:leading-[1.4]">
                What you see
              </dt>
              <dd className="mt-1 text-[13px] leading-[1.35] font-semibold text-text-primary sm:text-[14px] sm:leading-[1.4]">
                Your Drive
              </dd>
            </div>
            <div>
              <dt className="text-[11px] leading-[1.35] text-text-muted sm:text-[12px] sm:leading-[1.4]">
                File bytes live in
              </dt>
              <dd className="mt-1 text-[13px] leading-[1.35] font-semibold text-text-primary sm:text-[14px] sm:leading-[1.4]">
                Google only
              </dd>
            </div>
            <div>
              <dt className="text-[11px] leading-[1.35] text-text-muted sm:text-[12px] sm:leading-[1.4]">
                Accounts
              </dt>
              <dd className="mt-1 text-[13px] leading-[1.35] font-semibold text-text-primary sm:text-[14px] sm:leading-[1.4]">
                1…N
              </dd>
            </div>
          </motion.dl>
        </div>

        <div className="min-w-0 overflow-hidden">
          <HeroUnificationDiagram />
        </div>
      </div>
    </section>
  );
}
