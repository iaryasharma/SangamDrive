import Link from "next/link";
import { HardDrive } from "lucide-react";
import { UserAvatar } from "@/components/auth/user-avatar";
import { SettingsForms } from "@/components/settings/settings-forms";
import { DriveViewModeToggle } from "@/components/settings/drive-view-mode-toggle";
import { getDriveViewMode, userHasFullAccessAccount } from "@/features/settings/drive-view-mode";
import { getAuthProfile } from "@/lib/auth/profile";
import { requireSessionUser } from "@/lib/auth/session";
import { ensureAppUser } from "@/lib/users";

export default async function SettingsPage() {
  const user = await requireSessionUser();
  await ensureAppUser({ id: user.id, email: user.email });
  const profile = getAuthProfile(user);
  const driveViewMode = await getDriveViewMode(user.id);
  const hasFullAccessAccount = await userHasFullAccessAccount(user.id);
  const email = profile.email ?? "";
  const hasEmail = Boolean(profile.email);

  return (
    <div className="mx-auto flex w-full max-w-[920px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.03em] text-text-primary sm:text-[32px]">
            Settings
          </h1>
          <p className="mt-1.5 max-w-xl text-[15px] leading-[1.55] text-text-secondary">
            Manage your SangamDrive login. Google Drive connections live on{" "}
            <Link
              href="/accounts"
              className="font-semibold text-text-primary underline-offset-2 hover:underline"
            >
              My Drives
            </Link>
            .
          </p>
        </div>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border bg-surface-card shadow-xs">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex min-w-0 items-center gap-4">
            <UserAvatar
              name={profile.displayName}
              initials={profile.initials}
              avatarUrl={profile.avatarUrl}
              size={56}
            />
            <div className="min-w-0">
              <p className="truncate text-[17px] font-semibold tracking-[-0.02em] text-text-primary">
                {profile.name ?? "Your account"}
              </p>
              {profile.email ? (
                <p className="truncate text-[14px] text-text-secondary">
                  {profile.email}
                </p>
              ) : (
                <p className="text-[14px] text-text-muted">No email on file</p>
              )}
            </div>
          </div>
          <Link
            href="/accounts"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-[13px] font-semibold text-text-primary transition-colors hover:bg-surface"
          >
            <HardDrive className="size-3.5" aria-hidden />
            Manage Drives
          </Link>
        </div>
      </section>

      <section
        id="settings-drive-visibility"
        className="scroll-mt-6 rounded-2xl border border-border bg-surface-card p-5 shadow-xs sm:p-6"
      >
        <div className="mb-5">
          <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-text-primary">
            Drive visibility
          </h2>
          <p className="mt-1 max-w-2xl text-[14px] leading-[1.5] text-text-secondary">
            Index only the SangamDrive folder, or your full Drive. File bytes
            always stay in Google.
          </p>
        </div>
        <DriveViewModeToggle
          currentMode={driveViewMode}
          hasFullAccessAccount={hasFullAccessAccount}
        />
      </section>

      <SettingsForms email={hasEmail ? email : ""} />
    </div>
  );
}
