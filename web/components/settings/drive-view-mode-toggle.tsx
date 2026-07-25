"use client";

import { useActionState } from "react";
import { Check, FolderLock, HardDrive } from "lucide-react";
import {
  updateDriveViewModeAction,
  type DriveViewModeActionState,
} from "@/features/settings/actions";

const initialState: DriveViewModeActionState = {
  error: null,
  success: null,
  mode: null,
};

type DriveViewModeToggleProps = {
  currentMode: "managed" | "full";
  hasFullAccessAccount: boolean;
};

export function DriveViewModeToggle({
  currentMode,
  hasFullAccessAccount,
}: DriveViewModeToggleProps) {
  const [state, action, pending] = useActionState(
    updateDriveViewModeAction,
    initialState,
  );
  const active = state.mode ?? currentMode;

  return (
    <div className="flex flex-col gap-3">
      {!hasFullAccessAccount ? (
        <p className="rounded-xl border border-border bg-background px-3.5 py-3 text-[13px] leading-[1.5] text-text-secondary">
          Full Drive view needs at least one account connected with{" "}
          <span className="font-semibold text-text-primary">full Drive access</span>
          . Add or upgrade a Drive on{" "}
          <a
            href="/accounts"
            className="font-semibold text-text-primary underline-offset-2 hover:underline"
          >
            My Drives
          </a>
          .
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <ModeCard
          action={action}
          mode="managed"
          active={active === "managed"}
          pending={pending}
          icon={<FolderLock className="size-5" aria-hidden />}
          iconClass="bg-brand-mint/25 text-text-primary"
          title="SangamDrive folder only"
          body="Only see and manage files inside your SangamDrive folder. Uploads stay there. Other Drive files stay private from this dashboard."
          cta="Use folder only"
        />
        <ModeCard
          action={action}
          mode="full"
          active={active === "full"}
          pending={pending || !hasFullAccessAccount}
          disabled={!hasFullAccessAccount}
          icon={<HardDrive className="size-5" aria-hidden />}
          iconClass="bg-brand-lavender/30 text-text-primary"
          title="Full Drive view"
          body="Show My Drive and Shared with me across accounts that granted full Drive access. Run Sync after enabling."
          cta={
            hasFullAccessAccount ? "Enable full view" : "Needs full access"
          }
        />
      </div>

      {state.error ? (
        <p className="text-[14px] text-error-500" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p
          className="rounded-xl border border-success-500/25 bg-success-500/10 px-3.5 py-2.5 text-[14px] text-text-secondary"
          role="status"
        >
          {state.success}
        </p>
      ) : null}
    </div>
  );
}

function ModeCard({
  action,
  mode,
  active,
  pending,
  disabled = false,
  icon,
  iconClass,
  title,
  body,
  cta,
}: {
  action: (payload: FormData) => void;
  mode: "managed" | "full";
  active: boolean;
  pending: boolean;
  disabled?: boolean;
  icon: React.ReactNode;
  iconClass: string;
  title: string;
  body: string;
  cta: string;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="mode" value={mode} />
      <button
        type="submit"
        disabled={pending || active || disabled}
        className={`flex h-full w-full flex-col items-start gap-3 rounded-2xl border p-4 text-left transition-colors disabled:cursor-default sm:p-5 ${
          active
            ? "border-brand-mint/60 bg-brand-mint/10 ring-1 ring-brand-mint/35"
            : "border-border bg-background hover:border-text-muted hover:bg-surface"
        } ${disabled && !active ? "opacity-60" : ""}`}
      >
        <span
          className={`inline-flex size-10 items-center justify-center rounded-xl ${iconClass}`}
        >
          {icon}
        </span>
        <span className="text-[15px] font-semibold text-text-primary">
          {title}
        </span>
        <span className="text-[13px] leading-[1.5] text-text-secondary">
          {body}
        </span>
        {active ? (
          <span className="mt-auto inline-flex items-center gap-1.5 text-[12px] font-semibold text-success-500">
            <Check className="size-3.5" aria-hidden />
            Active
          </span>
        ) : (
          <span className="mt-auto inline-flex h-9 items-center rounded-xl border border-border bg-surface-card px-3 text-[13px] font-semibold text-text-primary">
            {cta}
          </span>
        )}
      </button>
    </form>
  );
}
