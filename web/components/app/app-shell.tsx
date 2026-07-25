import { AppShellClient } from "@/components/app/app-shell-client";
import { getStorageSummary } from "@/features/storage/service";
import { listConnectedAccounts } from "@/features/accounts/service";
import { getAuthProfile } from "@/lib/auth/profile";
import { requireSessionUser } from "@/lib/auth/session";

function greetingForNow(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export async function AppShell({ children }: { children: React.ReactNode }) {
  const user = await requireSessionUser();
  const profile = getAuthProfile(user);
  const firstName = profile.name?.split(/\s+/)[0] ?? null;

  const accounts = await listConnectedAccounts(user.id);
  let storage = null;
  if (accounts.length > 0) {
    try {
      const summary = await getStorageSummary(user.id);
      storage = {
        totalUsageBytes: summary.totalUsageBytes,
        totalLimitBytes: summary.totalLimitBytes,
        totalFreeBytes: summary.totalFreeBytes,
      };
    } catch {
      storage = null;
    }
  }

  const greeting = `${greetingForNow()}${firstName ? `, ${firstName}` : ""}`;
  const subtitle =
    accounts.length > 0
      ? "Everything looks synced and ready."
      : "Connect a Drive to get started.";

  return (
    <AppShellClient
      profile={{
        displayName: profile.displayName,
        email: profile.email,
        name: profile.name,
        initials: profile.initials,
        avatarUrl: profile.avatarUrl,
      }}
      storage={storage}
      greeting={greeting}
      subtitle={subtitle}
    >
      {children}
    </AppShellClient>
  );
}
