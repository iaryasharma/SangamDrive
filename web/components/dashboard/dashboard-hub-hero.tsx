"use client";

import Link from "next/link";
import { GoogleDriveIcon } from "@/components/icons/brand";
import { SangamMark } from "@/components/brand/sangam-logo";
import { ConnectAccountButton } from "@/components/accounts/connect-account-button";
import type { AccountStorageRow } from "@/features/storage/types";
import { formatBytes } from "@/lib/format";

const NODE_COLORS = [
  "var(--sd-brand-mint)",
  "var(--sd-brand-ochre)",
  "var(--sd-brand-pink)",
  "var(--sd-brand-lavender)",
  "var(--sd-brand-peach)",
] as const;

type DashboardHubHeroProps = {
  accounts: AccountStorageRow[];
};

/** Positions for up to 5 satellite nodes around the hub (viewBox 400×220). */
function nodePos(index: number, total: number): { x: number; y: number } {
  const slots = [
    { x: 70, y: 48 },
    { x: 330, y: 48 },
    { x: 55, y: 160 },
    { x: 345, y: 160 },
    { x: 200, y: 28 },
  ];
  if (total === 1) return { x: 70, y: 100 };
  if (total === 2) return index === 0 ? { x: 70, y: 90 } : { x: 330, y: 90 };
  return slots[index % slots.length]!;
}

export function DashboardHubHero({ accounts }: DashboardHubHeroProps) {
  const shown = accounts.slice(0, 5);
  const CX = 200;
  const CY = 118;

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-[linear-gradient(135deg,var(--sd-background)_0%,var(--sd-surface)_50%,var(--sd-brand-mint)_160%)]">
      <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-4">
        <div className="relative z-10">
          <h2 className="max-w-[16ch] text-[28px] leading-[1.15] font-medium tracking-[-0.03em] text-text-primary sm:text-[32px]">
            All your drives.{" "}
            <span className="text-brand-mint">One seamless hub.</span>
          </h2>
          <p className="mt-3 max-w-md text-[15px] leading-[1.55] text-text-secondary">
            {accounts.length} drive{accounts.length === 1 ? "" : "s"} connected
            and ready. Access files across accounts without tab-switching.
          </p>
          <div className="mt-6">
            <ConnectAccountButton className="items-start" />
          </div>
        </div>

        <div className="relative mx-auto aspect-[400/220] w-full max-w-lg">
          <svg
            viewBox="0 0 400 220"
            className="absolute inset-0 h-full w-full"
            aria-hidden
          >
            <circle
              cx={CX}
              cy={CY}
              r="46"
              fill="none"
              stroke="var(--sd-border)"
              strokeDasharray="3 7"
              opacity="0.9"
            />
            <circle
              cx={CX}
              cy={CY}
              r="58"
              fill="none"
              stroke="var(--sd-brand-mint)"
              strokeWidth="1"
              strokeDasharray="5 9"
              opacity="0.55"
            />
            {shown.map((account, index) => {
              const pos = nodePos(index, shown.length);
              const color = NODE_COLORS[index % NODE_COLORS.length]!;
              return (
                <g key={account.id}>
                  <path
                    d={`M ${pos.x} ${pos.y} Q ${(pos.x + CX) / 2} ${(pos.y + CY) / 2 - 20}, ${CX} ${CY}`}
                    fill="none"
                    stroke={color}
                    strokeWidth="1.5"
                    opacity="0.45"
                    strokeDasharray="4 5"
                  />
                  <circle cx={pos.x} cy={pos.y} r="3" fill={color} />
                </g>
              );
            })}
          </svg>

          <div className="absolute top-1/2 left-1/2 z-10 flex size-[72px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface-card shadow-[0_12px_40px_-16px_rgba(20,16,12,0.28)]">
            <SangamMark size={36} />
          </div>

          {shown.map((account, index) => {
            const pos = nodePos(index, shown.length);
            const left = `${(pos.x / 400) * 100}%`;
            const top = `${(pos.y / 220) * 100}%`;
            return (
              <Link
                key={account.id}
                href={`/files?account=${account.id}`}
                className="absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-xl border border-border bg-surface-card px-2.5 py-2 shadow-sm transition-transform hover:scale-[1.03]"
                style={{ left, top }}
                title={account.googleEmail}
              >
                <span className="flex size-7 items-center justify-center rounded-lg bg-surface-strong">
                  <GoogleDriveIcon size={14} />
                </span>
                <span className="hidden max-w-[88px] sm:block">
                  <span className="block truncate text-[10px] font-semibold text-text-primary">
                    {account.googleEmail.split("@")[0]}
                  </span>
                  <span className="block truncate text-[9px] text-text-muted">
                    {formatBytes(account.usageBytes)} used
                  </span>
                </span>
              </Link>
            );
          })}

          {accounts.length === 0 ? (
            <p className="absolute inset-x-0 bottom-2 text-center text-[12px] text-text-muted">
              No drives connected yet
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
