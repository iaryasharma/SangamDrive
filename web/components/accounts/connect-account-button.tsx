"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FolderLock, HardDrive, Plus } from "lucide-react";
import type { DriveAccessMode } from "@/lib/constants";

type ConnectAccountButtonProps = {
  disabled?: boolean;
  variant?: "primary" | "secondary";
  className?: string;
  label?: string;
  /** Pre-select mode (e.g. upgrade to full). Opens chooser unless forced. */
  forceAccessMode?: DriveAccessMode;
};

export function ConnectAccountButton({
  disabled,
  variant = "primary",
  className = "",
  label = "Add Drive",
  forceAccessMode,
}: ConnectAccountButtonProps) {
  const router = useRouter();
  const [chooserOpen, setChooserOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [awaitingTab, setAwaitingTab] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedMode, setSelectedMode] = useState<DriveAccessMode | null>(
    forceAccessMode ?? null,
  );

  useEffect(() => {
    if (!awaitingTab) return;
    function onFocus() {
      router.refresh();
    }
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [awaitingTab, router]);

  async function startConnect(accessMode: DriveAccessMode) {
    setPending(true);
    setError(null);
    setChooserOpen(false);
    try {
      const response = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessMode }),
      });
      const body = (await response.json()) as {
        url?: string;
        error?: { message: string };
      };
      if (!response.ok || !body.url) {
        setError(body.error?.message ?? "Could not start Google Drive connect.");
        setPending(false);
        return;
      }

      const tab = document.createElement("a");
      tab.href = body.url;
      tab.target = "_blank";
      tab.rel = "noopener noreferrer";
      document.body.appendChild(tab);
      tab.click();
      tab.remove();

      setAwaitingTab(true);
      setPending(false);
    } catch {
      setError("Could not start Google Drive connect.");
      setPending(false);
    }
  }

  function onClick() {
    if (forceAccessMode) {
      void startConnect(forceAccessMode);
      return;
    }
    setChooserOpen(true);
  }

  const styles =
    variant === "primary"
      ? "bg-primary-500 text-on-primary hover:bg-primary-600"
      : "border border-border bg-surface-card text-text-primary hover:bg-surface";

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <button
        type="button"
        className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-[14px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${styles}`}
        disabled={disabled || pending}
        onClick={onClick}
      >
        <Plus className="size-4" aria-hidden />
        {pending ? "Opening Google…" : label}
      </button>
      {awaitingTab ? (
        <p className="text-[13px] text-text-muted">
          Finish signing in with Google in the new tab. This page will refresh
          when you return.
        </p>
      ) : null}
      {error ? (
        <p className="text-[14px] leading-5 text-error-500" role="alert">
          {error}
        </p>
      ) : null}

      {chooserOpen ? (
        <AccessModeChooser
          selected={selectedMode}
          onSelect={setSelectedMode}
          onCancel={() => {
            setChooserOpen(false);
            setSelectedMode(null);
          }}
          onConfirm={() => {
            if (selectedMode) void startConnect(selectedMode);
          }}
          busy={pending}
        />
      ) : null}
    </div>
  );
}

function AccessModeChooser({
  selected,
  onSelect,
  onCancel,
  onConfirm,
  busy,
}: {
  selected: DriveAccessMode | null;
  onSelect: (mode: DriveAccessMode) => void;
  onCancel: () => void;
  onConfirm: () => void;
  busy: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-primary-500/40 backdrop-blur-[2px]"
        aria-label="Close"
        disabled={busy}
        onClick={onCancel}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="drive-access-title"
        className="relative z-10 w-full max-w-lg rounded-2xl border border-border bg-surface-raised p-6 shadow-lg"
      >
        <h2
          id="drive-access-title"
          className="text-[18px] font-semibold tracking-[-0.02em] text-text-primary"
        >
          How should SangamDrive access this Drive?
        </h2>
        <p className="mt-2 text-[14px] leading-[1.55] text-text-secondary">
          You can start with folder-only access and upgrade to full Drive later
          by reconnecting.
        </p>

        <div className="mt-5 grid gap-3">
          <ModeOption
            active={selected === "managed"}
            icon={<FolderLock className="size-5" aria-hidden />}
            title="SangamDrive folder only"
            body="Uses Google’s drive.file scope. Only files in your SangamDrive folder. Best for a lighter consent screen."
            badge="Recommended"
            onClick={() => onSelect("managed")}
          />
          <ModeOption
            active={selected === "full"}
            icon={<HardDrive className="size-5" aria-hidden />}
            title="Full Drive access"
            body="Uses full drive scope. Browse My Drive and Shared with me across this account. May require Google verification for public apps."
            onClick={() => onSelect("full")}
          />
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-background px-4 text-[13px] font-semibold text-text-primary hover:bg-surface disabled:opacity-50"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="inline-flex h-10 items-center justify-center rounded-xl bg-primary-500 px-4 text-[13px] font-semibold text-on-primary hover:bg-primary-600 disabled:opacity-50"
            disabled={busy || !selected}
            onClick={onConfirm}
          >
            Continue with Google
          </button>
        </div>
      </div>
    </div>
  );
}

function ModeOption({
  active,
  icon,
  title,
  body,
  badge,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  title: string;
  body: string;
  badge?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition-colors ${
        active
          ? "border-brand-mint/60 bg-brand-mint/10 ring-1 ring-brand-mint/35"
          : "border-border bg-background hover:border-text-muted"
      }`}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-strong text-text-primary">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-[15px] font-semibold text-text-primary">
            {title}
          </span>
          {badge ? (
            <span className="rounded-full bg-brand-ochre/30 px-2 py-0.5 text-[10px] font-semibold text-text-primary">
              {badge}
            </span>
          ) : null}
        </span>
        <span className="mt-1 block text-[13px] leading-[1.45] text-text-secondary">
          {body}
        </span>
      </span>
    </button>
  );
}
