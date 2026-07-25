"use client";

import { useActionState } from "react";
import { CheckCircle2, KeyRound, LogOut, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  signOutAction,
  updateEmailAction,
  updatePasswordAction,
  type AuthActionState,
} from "@/features/auth/actions";

const initialState: AuthActionState = { error: null, success: null };

type SettingsFormsProps = {
  email: string;
};

function FormFeedback({
  error,
  success,
}: {
  error: string | null;
  success: string | null;
}) {
  if (error) {
    return (
      <p
        className="rounded-xl border border-error-500/25 bg-error-500/10 px-3.5 py-2.5 text-[14px] leading-5 text-error-500"
        role="alert"
      >
        {error}
      </p>
    );
  }
  if (success) {
    return (
      <p
        className="flex items-start gap-2 rounded-xl border border-success-500/25 bg-success-500/10 px-3.5 py-2.5 text-[14px] leading-5 text-text-secondary"
        role="status"
      >
        <CheckCircle2
          className="mt-0.5 size-4 shrink-0 text-success-500"
          aria-hidden
        />
        <span>{success}</span>
      </p>
    );
  }
  return null;
}

function SectionIcon({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "mint" | "ochre" | "coral";
}) {
  const tones = {
    neutral: "bg-surface-strong text-text-secondary",
    mint: "bg-brand-mint/20 text-text-primary",
    ochre: "bg-brand-ochre/25 text-text-primary",
    coral: "bg-brand-coral/15 text-brand-coral",
  } as const;

  return (
    <div
      className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}
    >
      {children}
    </div>
  );
}

export function SettingsForms({ email }: SettingsFormsProps) {
  const [emailState, emailAction, emailPending] = useActionState(
    updateEmailAction,
    initialState,
  );
  const [passwordState, passwordAction, passwordPending] = useActionState(
    updatePasswordAction,
    initialState,
  );

  return (
    <div className="flex flex-col gap-6">
      <section
        id="settings-email"
        className="scroll-mt-6 rounded-2xl border border-border bg-surface-card p-5 shadow-xs sm:p-6"
      >
        <div className="flex items-start gap-3.5">
          <SectionIcon tone="mint">
            <Mail className="size-4" aria-hidden />
          </SectionIcon>
          <div className="min-w-0 flex-1">
            <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-text-primary">
              Email
            </h2>
            <p className="mt-1 text-[14px] leading-[1.5] text-text-secondary">
              We’ll send a confirmation link before the new address becomes
              active.
            </p>
            <form
              action={emailAction}
              className="mt-5 flex max-w-md flex-col gap-4"
            >
              <Input
                label="Email address"
                name="email"
                type="email"
                autoComplete="email"
                required
                defaultValue={email}
                placeholder="you@example.com"
              />
              <FormFeedback
                error={emailState.error}
                success={emailState.success}
              />
              <div>
                <Button type="submit" className="rounded-xl" disabled={emailPending}>
                  {emailPending ? "Saving…" : "Save email"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </section>

      <section
        id="settings-password"
        className="scroll-mt-6 rounded-2xl border border-border bg-surface-card p-5 shadow-xs sm:p-6"
      >
        <div className="flex items-start gap-3.5">
          <SectionIcon tone="ochre">
            <KeyRound className="size-4" aria-hidden />
          </SectionIcon>
          <div className="min-w-0 flex-1">
            <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-text-primary">
              Password
            </h2>
            <p className="mt-1 text-[14px] leading-[1.5] text-text-secondary">
              Use at least 8 characters. You’ll need this the next time you sign
              in.
            </p>
            <form
              action={passwordAction}
              className="mt-5 flex max-w-md flex-col gap-4"
            >
              <Input
                label="New password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                placeholder="At least 8 characters"
              />
              <Input
                label="Confirm password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
              />
              <FormFeedback
                error={passwordState.error}
                success={passwordState.success}
              />
              <div>
                <Button
                  type="submit"
                  className="rounded-xl"
                  disabled={passwordPending}
                >
                  {passwordPending ? "Saving…" : "Save password"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </section>

      <section
        id="settings-session"
        className="scroll-mt-6 rounded-2xl border border-border bg-surface-card p-5 shadow-xs sm:p-6"
      >
        <div className="flex items-start gap-3.5">
          <SectionIcon tone="coral">
            <LogOut className="size-4" aria-hidden />
          </SectionIcon>
          <div className="min-w-0 flex-1">
            <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-text-primary">
              Session
            </h2>
            <p className="mt-1 max-w-lg text-[14px] leading-[1.5] text-text-secondary">
              Sign out on this device. Connected Google Drives stay linked for
              next time.
            </p>
            <form action={signOutAction} className="mt-5">
              <Button
                type="submit"
                variant="secondary"
                className="gap-2 rounded-xl"
              >
                <LogOut className="size-4" aria-hidden />
                Log out
              </Button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
