"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Menu } from "lucide-react";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { UserAvatar } from "@/components/auth/user-avatar";
import {
  AppSidebar,
  type SidebarProfile,
  type SidebarStorage,
} from "@/components/app/app-sidebar";
import { UploadProgressPanel } from "@/components/uploads/upload-progress-panel";
import { UploadQueueProvider } from "@/components/uploads/upload-queue";
import { signOutAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";

type AppShellClientProps = {
  profile: SidebarProfile;
  storage: SidebarStorage;
  greeting: string;
  subtitle: string;
  children: ReactNode;
};

export function AppShellClient({
  profile,
  storage,
  greeting,
  subtitle,
  children,
}: AppShellClientProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <UploadQueueProvider>
      <div className="flex h-dvh min-h-0 bg-background">
        <AppSidebar
          profile={profile}
          storage={storage}
          mobileOpen={mobileOpen}
          onMobileOpenChange={setMobileOpen}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border bg-background/80 px-4 py-3 backdrop-blur-sm sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                className="inline-flex size-9 items-center justify-center rounded-xl text-text-secondary transition-colors hover:bg-surface hover:text-text-primary md:hidden"
                aria-label="Open menu"
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen(true)}
              >
                <Menu className="size-5" aria-hidden />
              </button>
              <div className="min-w-0 md:hidden">
                <Link
                  href="/dashboard"
                  className="text-[14px] font-semibold text-text-primary"
                >
                  SangamDrive
                </Link>
              </div>
              <div className="hidden min-w-0 md:block">
                <p className="truncate text-[15px] font-semibold text-text-primary">
                  {greeting}
                </p>
                <p className="truncate text-[13px] text-text-muted">{subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Link
                href="/settings"
                className="hidden rounded-full sm:block"
                title={profile.displayName}
              >
                <UserAvatar
                  name={profile.displayName}
                  initials={profile.initials}
                  avatarUrl={profile.avatarUrl}
                  size={34}
                />
              </Link>
              <form action={signOutAction}>
                <Button
                  type="submit"
                  variant="ghost"
                  className="px-3 text-[13px]"
                >
                  Log out
                </Button>
              </form>
            </div>
          </header>

          <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
        </div>
        <UploadProgressPanel />
      </div>
    </UploadQueueProvider>
  );
}
