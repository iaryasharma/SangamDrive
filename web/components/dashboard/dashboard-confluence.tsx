"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { GoogleDriveIcon } from "@/components/icons/brand";
import { SangamMark, SangamWordmark } from "@/components/brand/sangam-logo";
import type { StorageSummary } from "@/features/storage/types";
import { formatBytes, usagePercent } from "@/lib/format";

const RIBBON = [
  { fill: "bg-[#4285F4]", soft: "bg-[#4285F4]/10", text: "text-[#1a73e8]" },
  { fill: "bg-[#34A853]", soft: "bg-[#34A853]/10", text: "text-[#188038]" },
  { fill: "bg-[#FBBC04]", soft: "bg-[#FBBC04]/15", text: "text-[#b06000]" },
  { fill: "bg-brand-pink", soft: "bg-brand-pink/10", text: "text-brand-pink" },
  { fill: "bg-brand-lavender", soft: "bg-brand-lavender/25", text: "text-[#5b4a9e]" },
] as const;

type DashboardConfluenceProps = {
  summary: StorageSummary;
  firstName?: string | null;
};

function formatFetchedAt(iso: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "just now";
  const seconds = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  return new Date(iso).toLocaleString();
}

export function DashboardConfluence({
  summary,
  firstName,
}: DashboardConfluenceProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const accounts = summary.accounts;
  const shown = accounts.slice(0, 4);
  const extra = Math.max(0, accounts.length - shown.length);
  const percent = usagePercent(
    summary.totalUsageBytes,
    summary.totalLimitBytes,
  );

  return (
    <section
      aria-label="Connected drives confluence"
      className="overflow-hidden rounded-[24px] border border-border bg-surface-card"
    >
      <div className="grid lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        {/* Editorial intro */}
        <div className="flex flex-col justify-between gap-10 border-b border-border p-7 sm:p-9 lg:border-r lg:border-b-0">
          <div>
            <p className="text-[12px] font-semibold tracking-[1.6px] text-text-muted uppercase">
              Your Sangam
            </p>
            <h2 className="mt-3 max-w-[16ch] text-display-sm text-balance">
              {firstName ? `${firstName}, ` : ""}
              many Drives.
              <span className="text-text-muted"> One place.</span>
            </h2>
            <p className="mt-4 max-w-md text-[15px] leading-[1.6] text-text-secondary">
              Storage from every connected Google account, joined into a single
              calm view — without moving a byte off Google.
            </p>
          </div>

          <div>
            <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
              <div>
                <p className="text-[11px] font-semibold tracking-[1.3px] text-text-muted uppercase">
                  Free
                </p>
                <p className="mt-1 text-[36px] leading-none font-medium tracking-[-0.03em] text-text-primary sm:text-[40px]">
                  {formatBytes(summary.totalFreeBytes)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-[1.3px] text-text-muted uppercase">
                  Used
                </p>
                <p className="mt-1 text-[22px] leading-none font-medium tracking-[-0.02em] text-text-primary">
                  {formatBytes(summary.totalUsageBytes)}
                  <span className="text-[15px] font-normal text-text-muted">
                    {" "}
                    / {formatBytes(summary.totalLimitBytes)}
                  </span>
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-[1.3px] text-text-muted uppercase">
                  Streams
                </p>
                <p className="mt-1 text-[22px] leading-none font-medium text-text-primary">
                  {accounts.length}
                </p>
              </div>
            </div>

            <div
              className="mt-6 h-2 overflow-hidden rounded-full bg-surface-strong"
              role="progressbar"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Combined storage used"
            >
              <motion.div
                className="h-full rounded-full bg-brand-ochre"
                initial={reduceMotion ? false : { width: 0 }}
                animate={{ width: `${percent}%` }}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link
                href="/files"
                className="inline-flex h-10 items-center gap-1.5 rounded-md bg-primary-500 px-4 text-[13px] font-semibold text-on-primary transition-colors hover:bg-primary-600"
              >
                Browse files
                <ArrowUpRight className="size-3.5" aria-hidden />
              </Link>
              <Link
                href="/accounts"
                className="text-[13px] font-semibold text-text-secondary underline-offset-2 hover:text-text-primary hover:underline"
              >
                Manage accounts
              </Link>
              <span className="text-[12px] text-text-muted">
                Updated {formatFetchedAt(summary.fetchedAt)}
              </span>
            </div>
          </div>
        </div>

        {/* Merge diagram */}
        <div className="relative bg-[linear-gradient(180deg,var(--sd-background)_0%,var(--sd-surface)_100%)] p-6 sm:p-8 lg:p-9">
          <p className="mb-5 text-[11px] font-semibold tracking-[1.4px] text-text-muted uppercase">
            How they join
          </p>

          <ul className="relative flex flex-col gap-2.5">
            {shown.map((account, index) => {
              const ribbon = RIBBON[index % RIBBON.length]!;
              const pct = usagePercent(account.usageBytes, account.limitBytes);
              const healthy = account.status === "healthy";
              // Indent increases then meets at the bottom — braid into Sangam
              const indent =
                shown.length <= 1
                  ? 0
                  : Math.round(
                      (1 - Math.abs(index - (shown.length - 1) / 2) / ((shown.length - 1) / 2 || 1)) *
                        28,
                    );

              return (
                <motion.li
                  key={account.id}
                  initial={reduceMotion ? false : { opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    delay: index * 0.07,
                    duration: 0.4,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{ marginLeft: indent }}
                  className="relative"
                >
                  {/* Connector stem toward confluence */}
                  {index < shown.length - 1 ? (
                    <span
                      className={`pointer-events-none absolute top-full left-6 z-0 h-2.5 w-px ${ribbon.fill} opacity-30`}
                      aria-hidden
                    />
                  ) : null}
                  <Link
                    href={`/files?account=${account.id}`}
                    className="relative z-[1] flex items-center gap-3 rounded-2xl border border-border bg-surface-card px-3.5 py-3 transition-colors hover:border-text-muted hover:bg-background"
                  >
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${ribbon.soft}`}
                    >
                      <GoogleDriveIcon size={20} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-[14px] font-semibold text-text-primary">
                          {account.googleEmail}
                        </p>
                        <span
                          className={`size-1.5 shrink-0 rounded-full ${healthy ? ribbon.fill : "bg-warning-500"}`}
                        />
                      </div>
                      {healthy ? (
                        <div className="mt-2 flex items-center gap-2">
                          <div className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-strong">
                            <div
                              className={`h-full rounded-full ${ribbon.fill}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="shrink-0 text-[11px] text-text-muted">
                            {formatBytes(account.freeBytes)} free
                          </span>
                        </div>
                      ) : (
                        <p className="mt-1 text-[11px] text-warning-500">
                          Reconnect required
                        </p>
                      )}
                    </div>
                    <ArrowUpRight
                      className="size-4 shrink-0 text-text-muted"
                      aria-hidden
                    />
                  </Link>
                </motion.li>
              );
            })}

            {extra > 0 ? (
              <li className="pl-2">
                <Link
                  href="/accounts"
                  className="text-[13px] font-semibold text-text-secondary underline-offset-2 hover:underline"
                >
                  +{extra} more connected
                </Link>
              </li>
            ) : null}
          </ul>

          {/* Confluence mouth */}
          <div className="relative mt-1 flex justify-center pt-2 pb-1" aria-hidden>
            <svg
              width="120"
              height="36"
              viewBox="0 0 120 36"
              className="text-border"
            >
              <path
                d="M20 0 C20 18, 48 28, 60 28 C72 28, 100 18, 100 0"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <motion.path
                d="M20 0 C20 18, 48 28, 60 28 C72 28, 100 18, 100 0"
                fill="none"
                stroke="var(--sd-brand-teal)"
                strokeWidth="1.5"
                strokeDasharray="4 6"
                initial={false}
                animate={
                  reduceMotion ? undefined : { strokeDashoffset: [24, 0] }
                }
                transition={{
                  duration: 2.2,
                  repeat: Infinity,
                  ease: "linear",
                }}
                opacity="0.7"
              />
            </svg>
          </div>

          <motion.div
            className="rounded-2xl bg-brand-teal px-5 py-5 text-on-dark sm:px-6"
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center gap-4">
              <SangamMark size={40} />
              <div className="min-w-0 flex-1">
                <SangamWordmark height={22} onDark className="opacity-95" />
                <p className="mt-1.5 text-[13px] text-on-dark/75">
                  All streams arrive here — browse, upload, sync.
                </p>
              </div>
              <Link
                href="/files"
                className="hidden shrink-0 rounded-full bg-on-dark px-3.5 py-2 text-[12px] font-semibold text-[#0A0A0A] sm:inline-flex"
              >
                Open
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
