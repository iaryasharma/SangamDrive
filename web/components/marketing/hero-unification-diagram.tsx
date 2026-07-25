"use client";

import { useRef, useSyncExternalStore } from "react";
import { motion, useReducedMotion } from "motion/react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Activity, CloudUpload, Files, Radio } from "lucide-react";
import { GoogleDriveIcon } from "@/components/icons/brand";

gsap.registerPlugin(useGSAP);

type AccountCard = {
  email: string;
  used: string;
  total: string;
  pct: number;
  status: string;
  statusKind: "connected" | "syncing" | "live";
  accent: string;
  bar: string;
  ring: string;
};

const ACCOUNTS: AccountCard[] = [
  {
    email: "john.doe@gmail.com",
    used: "10.5 GB",
    total: "15 GB",
    pct: 70,
    status: "Connected",
    statusKind: "connected",
    accent: "#4285F4",
    bar: "from-[#4285F4] to-[#8ab4f8]",
    ring: "ring-[#4285F4]/25",
  },
  {
    email: "sarah.smith@work.com",
    used: "18.2 GB",
    total: "30 GB",
    pct: 61,
    status: "Syncing…",
    statusKind: "syncing",
    accent: "#34A853",
    bar: "from-[#34A853] to-[#81c995]",
    ring: "ring-[#34A853]/25",
  },
  {
    email: "team.project@company.com",
    used: "45.1 GB",
    total: "100 GB",
    pct: 45,
    status: "Live Sync",
    statusKind: "live",
    accent: "#FBBC04",
    bar: "from-[#FBBC04] to-[#F9AB00]",
    ring: "ring-[#FBBC04]/30",
  },
];

const STATS = [
  { label: "Today", value: "+2.5 GB", icon: CloudUpload },
  { label: "Accounts", value: "3 linked", icon: Activity },
  { label: "Files", value: "12,450", icon: Files },
  { label: "Uptime", value: "99.9%", icon: Radio },
] as const;

/** Shared meeting point in the flow SVG viewBox (all 3 rays end here). */
const NEXUS = { x: 200, y: 180 } as const;

function StatusDot({ kind }: { kind: AccountCard["statusKind"] }) {
  if (kind === "syncing") {
    return (
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#34A853] opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#34A853]" />
      </span>
    );
  }
  if (kind === "live") {
    return (
      <span className="inline-flex h-2 w-2 rounded-full bg-[#F9AB00] shadow-[0_0_8px_#F9AB00]" />
    );
  }
  return <span className="inline-flex h-2 w-2 rounded-full bg-[#4285F4]" />;
}

function DriveAccountCard({
  account,
  index,
  reduceMotion,
}: {
  account: AccountCard;
  index: number;
  reduceMotion: boolean;
}) {
  return (
    // Outer: GSAP float only — never put hover transforms here
    <div
      className="hero-drive-card w-full max-w-none sm:max-w-[280px] lg:max-w-[220px]"
      style={{ zIndex: 10 - index }}
    >
      <motion.article
        className={`group relative rounded-2xl border border-border/80 bg-[var(--sd-hero-art-panel)] p-3 shadow-[0_12px_40px_-18px_rgba(10,10,10,0.28)] ring-1 transition-[transform,box-shadow] duration-300 ease-out motion-safe:hover:scale-[1.03] motion-safe:hover:shadow-[0_18px_44px_-14px_rgba(10,10,10,0.4)] sm:p-3.5 ${account.ring}`}
        initial={
          reduceMotion ? false : { opacity: 0, y: 16, x: 0, rotate: 0 }
        }
        animate={{ opacity: 1, y: 0, x: 0, rotate: 0 }}
        transition={{
          duration: 0.7,
          delay: 0.15 + index * 0.12,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 ring-2 transition-opacity duration-300 group-hover:opacity-100"
          style={{ boxShadow: `inset 0 0 0 1px ${account.accent}55` }}
          aria-hidden
        />
        <div className="relative flex items-start gap-2.5">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 ease-out motion-safe:group-hover:scale-105"
            style={{ background: `${account.accent}18` }}
          >
            <GoogleDriveIcon size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-semibold tracking-[-0.01em] text-text-primary">
              {account.email}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border/80">
              <motion.div
                className={`h-full rounded-full bg-gradient-to-r ${account.bar}`}
                initial={
                  reduceMotion ? { width: `${account.pct}%` } : { width: 0 }
                }
                animate={{ width: `${account.pct}%` }}
                transition={{
                  duration: 1.1,
                  delay: 0.55 + index * 0.12,
                  ease: "easeOut",
                }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <p className="text-[10px] text-text-muted">
                {account.used} / {account.total}
              </p>
              <p className="inline-flex items-center gap-1.5 text-[10px] font-medium text-text-secondary">
                <StatusDot kind={account.statusKind} />
                {account.status}
              </p>
            </div>
          </div>
        </div>
      </motion.article>
    </div>
  );
}

function UnifiedDashboardCard({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <motion.article
      className="hero-unified-card relative w-full max-w-none rounded-2xl border border-border/80 bg-[var(--sd-hero-art-panel)] p-3.5 shadow-[0_20px_50px_-20px_rgba(10,10,10,0.35)] sm:max-w-[320px] sm:p-4 lg:max-w-[270px]"
      initial={reduceMotion ? false : { opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.8, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[14px] font-semibold tracking-[-0.02em] text-text-primary">
            Unified dashboard
          </p>
          <p className="text-[10px] text-text-muted">All drives · one view</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34A853]/30 bg-[#34A853]/10 px-2 py-1 text-[10px] font-semibold text-[#1e7e34]">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#34A853] opacity-50" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#34A853]" />
          </span>
          Live Syncing
        </span>
      </div>

      <p className="mt-4 text-[22px] font-medium tracking-[-0.03em] text-text-primary">
        73.8 GB
        <span className="ml-1.5 text-[13px] font-normal text-text-muted">
          / 145 GB
        </span>
      </p>

      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-border/70">
        <motion.div
          className="hero-unified-bar relative h-full rounded-full"
          style={{
            background:
              "linear-gradient(90deg, #4285F4 0%, #34A853 45%, #FBBC04 100%)",
          }}
          initial={reduceMotion ? { width: "51%" } : { width: 0 }}
          animate={{ width: "51%" }}
          transition={{ duration: 1.4, delay: 0.75, ease: "easeOut" }}
        >
          <span className="hero-bar-sheen absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
        </motion.div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {STATS.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              className="rounded-xl border border-border/60 bg-background/70 px-2.5 py-2"
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.95 + i * 0.08, duration: 0.4 }}
            >
              <div className="flex items-center gap-1.5 text-text-muted">
                <Icon size={11} aria-hidden />
                <span className="text-[9px] font-medium uppercase tracking-[0.06em]">
                  {stat.label}
                </span>
              </div>
              <p className="mt-1 text-[12px] font-semibold text-text-primary">
                {stat.value}
              </p>
            </motion.div>
          );
        })}
      </div>
    </motion.article>
  );
}

/** Orbital confluence core — no brand mark. */
function ConfluenceNexus({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <motion.div
      className="hero-nexus relative z-20 flex h-[88px] w-[88px] items-center justify-center"
      initial={reduceMotion ? false : { scale: 0.55, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.5, type: "spring", stiffness: 200, damping: 16 }}
      aria-hidden
    >
      <div
        className="hero-nexus-glow absolute inset-[-28%] rounded-full opacity-80 blur-xl"
        style={{
          background:
            "radial-gradient(circle, #FF4D8B66 0%, #B8A4ED55 35%, #4285F444 60%, transparent 75%)",
        }}
      />

      {/* Outer orbit + blue bead */}
      <div className="hero-orbit-outer absolute inset-0 rounded-full border border-dashed border-[#B8A4ED]/50">
        <span className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#4285F4] shadow-[0_0_10px_#4285F4]" />
      </div>

      {/* Mid orbit + green bead */}
      <div className="hero-orbit-mid absolute inset-[12%] rounded-full border border-[#4285F4]/35">
        <span className="absolute bottom-0 left-1/2 h-2 w-2 -translate-x-1/2 translate-y-1/2 rounded-full bg-[#34A853] shadow-[0_0_10px_#34A853]" />
      </div>

      {/* Inner pulse ring + gold bead */}
      <div className="hero-orbit-inner absolute inset-[28%] rounded-full border-2 border-[#34A853]/40">
        <span className="absolute right-0 top-1/2 h-2 w-2 translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FBBC04] shadow-[0_0_10px_#FBBC04]" />
      </div>

      {/* Energy core */}
      <div className="hero-nexus-core relative h-7 w-7 rounded-full bg-gradient-to-br from-[#FF4D8B] via-[#B8A4ED] to-[#E8B94A] shadow-[0_0_24px_rgba(255,77,139,0.55)]">
        <div className="absolute inset-[22%] rounded-full bg-background/90" />
        <div className="hero-nexus-spark absolute inset-[34%] rounded-full bg-gradient-to-br from-[#4285F4] to-[#34A853]" />
      </div>
    </motion.div>
  );
}

/**
 * Hub-and-spoke diagram without a framed container.
 * Three Drive rays meet at a shared confluence core, then flow to the unified card.
 */
const emptySubscribe = () => () => {};

export function HeroUnificationDiagram() {
  const rootRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion() ?? false;
  // Only run GSAP after client hydration; false on the server, true after mount.
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  useGSAP(
    () => {
      if (reduceMotion || !mounted) return;

      const ctx = gsap.context(() => {
        gsap.to(".hero-drive-card", {
          y: "+=6",
          duration: 2.4,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
          stagger: { each: 0.35, from: "start" },
        });

        gsap.to(".hero-unified-card", {
          y: "-=5",
          duration: 2.8,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
        });

        gsap.fromTo(
          ".hero-flow-path",
          { strokeDashoffset: 160 },
          {
            strokeDashoffset: 0,
            duration: 1.5,
            stagger: 0.12,
            ease: "power2.out",
          },
        );

        gsap.to(".hero-flow-path", {
          strokeDashoffset: -48,
          duration: 2,
          ease: "none",
          repeat: -1,
          delay: 1.5,
        });

        gsap.to(".hero-nexus-glow", {
          scale: 1.18,
          opacity: 0.95,
          duration: 1.6,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
        });

        gsap.to(".hero-orbit-outer", {
          rotate: 360,
          duration: 14,
          ease: "none",
          repeat: -1,
        });

        gsap.to(".hero-orbit-mid", {
          rotate: -360,
          duration: 9,
          ease: "none",
          repeat: -1,
        });

        gsap.to(".hero-orbit-inner", {
          scale: 1.08,
          opacity: 0.55,
          duration: 1.2,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
        });

        gsap.to(".hero-nexus-core", {
          scale: 1.12,
          duration: 1.4,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
        });

        gsap.to(".hero-nexus-spark", {
          rotate: 360,
          duration: 3.5,
          ease: "none",
          repeat: -1,
        });

        gsap.to(".hero-bar-sheen", {
          x: "220%",
          duration: 1.8,
          ease: "power1.inOut",
          repeat: -1,
          repeatDelay: 1.2,
        });

        document
          .querySelectorAll<SVGCircleElement>(".hero-packet")
          .forEach((el, i) => {
            const pathId = el.getAttribute("data-path");
            if (!pathId) return;
            const path = document.querySelector<SVGPathElement>(pathId);
            if (!path) return;
            const length = path.getTotalLength();
            const progress = { t: 0 };

            gsap.fromTo(
              el,
              { opacity: 0 },
              { opacity: 1, duration: 0.2, delay: 1.1 + i * 0.2 },
            );

            gsap.to(progress, {
              t: 1,
              duration: 2.2 + i * 0.18,
              repeat: -1,
              delay: 1.1 + i * 0.28,
              ease: "none",
              onUpdate: () => {
                const pt = path.getPointAtLength(progress.t * length);
                gsap.set(el, { attr: { cx: pt.x, cy: pt.y } });
              },
            });
          });
      }, rootRef);

      return () => ctx.revert();
    },
    { scope: rootRef, dependencies: [mounted, reduceMotion] },
  );

  return (
    <div
      ref={rootRef}
      className="relative w-full overflow-x-clip"
      role="img"
      aria-label="Three Google Drive accounts converging into one unified dashboard"
    >
      {/* Soft atmosphere — no framed panel */}
      <div
        className="pointer-events-none absolute top-4 left-0 h-32 w-32 rounded-full opacity-30 blur-3xl sm:-left-10 sm:h-44 sm:w-44 sm:opacity-35"
        style={{
          background: "radial-gradient(circle, #4285F450, transparent 70%)",
        }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute right-0 bottom-6 h-36 w-36 rounded-full opacity-25 blur-3xl sm:-right-8 sm:bottom-8 sm:h-52 sm:w-52 sm:opacity-30"
        style={{
          background: "radial-gradient(circle, #FF4D8B40, transparent 70%)",
        }}
        aria-hidden
      />

      <div className="relative flex flex-col items-stretch gap-3 lg:grid lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)_minmax(0,270px)] lg:items-center lg:gap-0">
        {/* Source drives */}
        <div className="relative z-10 flex flex-col items-stretch gap-2.5 sm:items-center sm:gap-3 lg:items-stretch">
          {ACCOUNTS.map((account, index) => (
            <DriveAccountCard
              key={account.email}
              account={account}
              index={index}
              reduceMotion={reduceMotion}
            />
          ))}
        </div>

        {/* Mobile: compact vertical confluence */}
        <div className="relative z-0 mx-auto flex h-[140px] w-full max-w-[220px] items-center justify-center lg:hidden">
          <svg
            className="absolute inset-0 h-full w-full overflow-visible"
            viewBox="0 0 200 160"
            fill="none"
            aria-hidden
            preserveAspectRatio="xMidYMid meet"
          >
            <defs>
              <linearGradient id="mRayIn" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4285F4" stopOpacity="0.9" />
                <stop offset="50%" stopColor="#34A853" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#FBBC04" stopOpacity="0.9" />
              </linearGradient>
              <linearGradient id="mRayOut" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#B8A4ED" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#FF4D8B" stopOpacity="0.4" />
              </linearGradient>
            </defs>
            <path
              id="hero-path-m-in"
              className="hero-flow-path"
              d="M 100 8 C 100 40, 100 50, 100 72"
              stroke="url(#mRayIn)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="4 8"
            />
            <path
              id="hero-path-m-out"
              className="hero-flow-path"
              d="M 100 88 C 100 110, 100 120, 100 152"
              stroke="url(#mRayOut)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="4 8"
            />
            {!reduceMotion && (
              <>
                <circle
                  className="hero-packet"
                  data-path="#hero-path-m-in"
                  r="3.5"
                  fill="#4285F4"
                  cx="100"
                  cy="8"
                />
                <circle
                  className="hero-packet"
                  data-path="#hero-path-m-out"
                  r="3.5"
                  fill="#B8A4ED"
                  cx="100"
                  cy="88"
                />
              </>
            )}
          </svg>
          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 scale-[0.82]">
            <ConfluenceNexus reduceMotion={reduceMotion} />
          </div>
        </div>

        {/* Desktop: horizontal rays + nexus */}
        <div className="relative z-0 mx-auto hidden h-[360px] w-full items-center justify-center lg:flex lg:max-w-none">
          <svg
            className="absolute inset-0 h-full w-full overflow-visible"
            viewBox="0 0 400 360"
            fill="none"
            aria-hidden
            preserveAspectRatio="xMidYMid meet"
          >
            <defs>
              <linearGradient id="rayBlue" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#4285F4" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#4285F4" stopOpacity="0.15" />
              </linearGradient>
              <linearGradient id="rayGreen" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#34A853" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#34A853" stopOpacity="0.15" />
              </linearGradient>
              <linearGradient id="rayGold" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FBBC04" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#FBBC04" stopOpacity="0.2" />
              </linearGradient>
              <linearGradient id="rayOut" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#B8A4ED" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#FF4D8B" stopOpacity="0.35" />
              </linearGradient>
              <filter id="rayGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="1.4" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <path
              d={`M 24 72 C 110 72, 150 ${NEXUS.y}, ${NEXUS.x} ${NEXUS.y}`}
              stroke="#4285F4"
              strokeWidth="8"
              strokeOpacity="0.12"
              strokeLinecap="round"
            />
            <path
              d={`M 24 ${NEXUS.y} C 120 ${NEXUS.y}, 150 ${NEXUS.y}, ${NEXUS.x} ${NEXUS.y}`}
              stroke="#34A853"
              strokeWidth="8"
              strokeOpacity="0.12"
              strokeLinecap="round"
            />
            <path
              d={`M 24 288 C 110 288, 150 ${NEXUS.y}, ${NEXUS.x} ${NEXUS.y}`}
              stroke="#FBBC04"
              strokeWidth="8"
              strokeOpacity="0.14"
              strokeLinecap="round"
            />

            <path
              id="hero-path-0"
              className="hero-flow-path"
              d={`M 24 72 C 110 72, 155 ${NEXUS.y}, ${NEXUS.x} ${NEXUS.y}`}
              stroke="url(#rayBlue)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="5 9"
              filter="url(#rayGlow)"
            />
            <path
              id="hero-path-1"
              className="hero-flow-path"
              d={`M 24 ${NEXUS.y} C 125 ${NEXUS.y}, 160 ${NEXUS.y}, ${NEXUS.x} ${NEXUS.y}`}
              stroke="url(#rayGreen)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="5 9"
              filter="url(#rayGlow)"
            />
            <path
              id="hero-path-2"
              className="hero-flow-path"
              d={`M 24 288 C 110 288, 155 ${NEXUS.y}, ${NEXUS.x} ${NEXUS.y}`}
              stroke="url(#rayGold)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="5 9"
              filter="url(#rayGlow)"
            />

            <path
              id="hero-path-out"
              className="hero-flow-path"
              d={`M ${NEXUS.x} ${NEXUS.y} C 260 ${NEXUS.y}, 300 ${NEXUS.y}, 376 ${NEXUS.y}`}
              stroke="url(#rayOut)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="5 9"
              filter="url(#rayGlow)"
            />

            {!reduceMotion && (
              <>
                <circle
                  className="hero-packet"
                  data-path="#hero-path-0"
                  r="4"
                  fill="#4285F4"
                  cx="24"
                  cy="72"
                />
                <circle
                  className="hero-packet"
                  data-path="#hero-path-1"
                  r="4"
                  fill="#34A853"
                  cx="24"
                  cy={NEXUS.y}
                />
                <circle
                  className="hero-packet"
                  data-path="#hero-path-2"
                  r="4"
                  fill="#FBBC04"
                  cx="24"
                  cy="288"
                />
                <circle
                  className="hero-packet"
                  data-path="#hero-path-out"
                  r="3.5"
                  fill="#B8A4ED"
                  cx={NEXUS.x}
                  cy={NEXUS.y}
                />
              </>
            )}
          </svg>

          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <ConfluenceNexus reduceMotion={reduceMotion} />
          </div>
        </div>

        {/* Unified output */}
        <div className="relative z-10 flex w-full justify-center lg:justify-end">
          <UnifiedDashboardCard reduceMotion={reduceMotion} />
        </div>
      </div>
    </div>
  );
}
