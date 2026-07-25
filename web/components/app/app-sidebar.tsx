"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import {
  FolderOpen,
  HardDrive,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeft,
  Settings,
  X,
} from "lucide-react";
import { SangamBrandLink, SangamMark } from "@/components/brand/sangam-logo";
import { UserAvatar } from "@/components/auth/user-avatar";
import { formatBytes, usagePercent } from "@/lib/format";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/accounts", label: "My Drives", icon: HardDrive },
  { href: "/files", label: "All files", icon: FolderOpen },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

const SIDEBAR_STORAGE_KEY = "sangamdrive-sidebar-collapsed";

export type SidebarProfile = {
  displayName: string;
  email: string | null;
  name: string | null;
  initials: string;
  avatarUrl: string | null;
};

export type SidebarStorage = {
  totalUsageBytes: string;
  totalLimitBytes: string | null;
  totalFreeBytes: string | null;
} | null;

type AppSidebarProps = {
  profile: SidebarProfile;
  storage: SidebarStorage;
  /** Controlled mobile drawer */
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
};

const collapsedListeners = new Set<() => void>();
let collapsedStorageBound = false;

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function handleCollapsedStorage(event: StorageEvent) {
  if (event.key === SIDEBAR_STORAGE_KEY) {
    for (const listener of collapsedListeners) listener();
  }
}

function subscribeCollapsed(listener: () => void) {
  collapsedListeners.add(listener);
  if (!collapsedStorageBound && typeof window !== "undefined") {
    window.addEventListener("storage", handleCollapsedStorage);
    collapsedStorageBound = true;
  }
  return () => {
    collapsedListeners.delete(listener);
  };
}

function useCollapsedPreference() {
  const collapsed = useSyncExternalStore(
    subscribeCollapsed,
    readCollapsed,
    () => false,
  );

  const setCollapsed = useCallback((next: boolean) => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
    } catch {
      /* ignore */
    }
    for (const listener of collapsedListeners) listener();
  }, []);

  return { collapsed, setCollapsed };
}

export function AppSidebar({
  profile,
  storage,
  mobileOpen = false,
  onMobileOpenChange,
}: AppSidebarProps) {
  const pathname = usePathname();
  const { collapsed, setCollapsed } = useCollapsedPreference();
  const percent = storage
    ? usagePercent(storage.totalUsageBytes, storage.totalLimitBytes)
    : 0;

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onMobileOpenChange?.(false);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [mobileOpen, onMobileOpenChange]);

  // Close mobile drawer on route change
  useEffect(() => {
    onMobileOpenChange?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on path change
  }, [pathname]);

  function navActive(href: (typeof NAV)[number]["href"]) {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const rail = (
    <aside
      className={`flex h-full flex-col overflow-hidden border-r border-border bg-surface-card transition-[width] duration-200 ease-out ${
        collapsed ? "w-[72px]" : "w-[248px]"
      }`}
      data-collapsed={collapsed ? "true" : "false"}
    >
      <div
        className={`flex items-center gap-2 pt-4 pb-3 ${
          collapsed ? "flex-col px-2" : "justify-between px-3"
        }`}
      >
        {collapsed ? (
          <Link
            href="/dashboard"
            className="flex size-10 items-center justify-center rounded-xl"
            aria-label="SangamDrive home"
          >
            <SangamMark size={28} />
          </Link>
        ) : (
          <SangamBrandLink href="/dashboard" markSize={32} wordmarkHeight={26} />
        )}
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className="inline-flex size-9 items-center justify-center rounded-xl text-text-muted transition-colors hover:bg-surface hover:text-text-primary"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand" : "Collapse"}
        >
          {collapsed ? (
            <PanelLeft className="size-4" aria-hidden />
          ) : (
            <PanelLeftClose className="size-4" aria-hidden />
          )}
        </button>
      </div>

      <nav
        className={`flex flex-1 flex-col gap-0.5 ${collapsed ? "px-2" : "px-3"}`}
        aria-label="App"
      >
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = navActive(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              className={`inline-flex items-center rounded-xl text-[13px] font-medium transition-colors ${
                collapsed
                  ? "size-11 justify-center"
                  : "gap-2.5 px-3 py-2.5"
              } ${
                active
                  ? "bg-brand-mint/20 text-text-primary ring-1 ring-brand-mint/35"
                  : "text-text-secondary hover:bg-surface hover:text-text-primary"
              }`}
            >
              <Icon className="size-4 shrink-0 opacity-80" aria-hidden />
              {!collapsed ? <span>{item.label}</span> : null}
              {collapsed ? <span className="sr-only">{item.label}</span> : null}
            </Link>
          );
        })}
      </nav>

      {!collapsed ? (
        storage ? (
          <div className="mx-3 mb-3 rounded-2xl border border-border bg-background p-3.5">
            <p className="text-[11px] font-semibold tracking-[1.2px] text-text-muted uppercase">
              Total storage
            </p>
            <p className="mt-1 text-[15px] font-semibold text-text-primary">
              {formatBytes(storage.totalLimitBytes)}
            </p>
            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-strong">
              <div
                className="h-full rounded-full bg-brand-ochre"
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-text-muted">
              {percent}% used · {formatBytes(storage.totalFreeBytes)} free
            </p>
            <Link
              href="/accounts"
              className="mt-3 inline-flex h-9 w-full items-center justify-center rounded-lg bg-primary-500 text-[12px] font-semibold text-on-primary transition-colors hover:bg-primary-600"
            >
              Manage Drives
            </Link>
          </div>
        ) : (
          <div className="mx-3 mb-3 rounded-2xl border border-dashed border-border p-3.5">
            <p className="text-[12px] text-text-secondary">
              Connect a Drive to see storage here.
            </p>
            <Link
              href="/accounts"
              className="mt-3 inline-flex h-9 w-full items-center justify-center rounded-lg bg-primary-500 text-[12px] font-semibold text-on-primary"
            >
              Connect Drive
            </Link>
          </div>
        )
      ) : storage ? (
        <div className="mx-2 mb-3 flex flex-col items-center gap-1.5">
          <div
            className="h-1.5 w-8 overflow-hidden rounded-full bg-surface-strong"
            title={`${percent}% used`}
          >
            <div
              className="h-full rounded-full bg-brand-ochre"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      ) : null}

      <div
        className={`border-t border-border py-3 ${collapsed ? "px-2" : "px-3"}`}
      >
        <Link
          href="/settings"
          title={collapsed ? profile.displayName : undefined}
          className={`flex items-center rounded-xl transition-colors hover:bg-surface ${
            collapsed ? "justify-center p-1.5" : "gap-2.5 px-2 py-2"
          }`}
        >
          <UserAvatar
            name={profile.displayName}
            initials={profile.initials}
            avatarUrl={profile.avatarUrl}
            size={collapsed ? 32 : 36}
          />
          {!collapsed ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-text-primary">
                {profile.name ?? profile.displayName}
              </p>
              {profile.email ? (
                <p className="truncate text-[11px] text-text-muted">
                  {profile.email}
                </p>
              ) : null}
            </div>
          ) : null}
        </Link>
      </div>
    </aside>
  );

  const mobilePanel = (
    <aside className="flex h-full w-[min(288px,88vw)] flex-col bg-surface-card shadow-lg">
      <div className="flex items-center justify-between px-3 pt-4 pb-3">
        <SangamBrandLink href="/dashboard" markSize={32} wordmarkHeight={26} />
        <button
          type="button"
          onClick={() => onMobileOpenChange?.(false)}
          className="inline-flex size-9 items-center justify-center rounded-xl text-text-muted hover:bg-surface hover:text-text-primary"
          aria-label="Close menu"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <nav className="flex flex-1 flex-col gap-0.5 px-3" aria-label="App mobile">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = navActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium ${
                active
                  ? "bg-brand-mint/20 text-text-primary ring-1 ring-brand-mint/35"
                  : "text-text-secondary hover:bg-surface hover:text-text-primary"
              }`}
            >
              <Icon className="size-4 shrink-0 opacity-80" aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-border px-3 py-3">
        <Link
          href="/settings"
          className="flex items-center gap-2.5 rounded-xl px-2 py-2 hover:bg-surface"
        >
          <UserAvatar
            name={profile.displayName}
            initials={profile.initials}
            avatarUrl={profile.avatarUrl}
            size={36}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-text-primary">
              {profile.name ?? profile.displayName}
            </p>
            {profile.email ? (
              <p className="truncate text-[11px] text-text-muted">
                {profile.email}
              </p>
            ) : null}
          </div>
        </Link>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden h-full md:flex">{rail}</div>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-primary-500/40 backdrop-blur-[2px]"
            aria-label="Close menu"
            onClick={() => onMobileOpenChange?.(false)}
          />
          <div className="absolute inset-y-0 left-0 animate-[sd-fade-up_0.2s_ease-out]">
            {mobilePanel}
          </div>
        </div>
      ) : null}
    </>
  );
}
