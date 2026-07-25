"use client";

import { useActionState, useId, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GoogleDriveIcon, GoogleIcon } from "@/components/icons/brand";
import {
  signInAction,
  signInWithGoogleAction,
  signUpAction,
  type AuthActionState,
} from "@/features/auth/actions";

const initialState: AuthActionState = { error: null, success: null };

type AuthFormProps = {
  mode: "login" | "signup";
};

export function AuthForm({ mode }: AuthFormProps) {
  const action = mode === "login" ? signInAction : signUpAction;
  const [state, formAction, pending] = useActionState(action, initialState);
  const [googleState, googleAction, googlePending] = useActionState(
    signInWithGoogleAction,
    initialState,
  );
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const termsId = useId();

  const error = state.error ?? googleState.error;
  const busy = pending || googlePending;
  const isSignup = mode === "signup";
  const canSubmitSignup = !isSignup || acceptedTerms;

  return (
    <div className="flex w-full flex-col gap-5">
      {isSignup ? (
        <TermsCheckbox
          id={termsId}
          checked={acceptedTerms}
          onChange={setAcceptedTerms}
        />
      ) : null}

      <form action={googleAction}>
        {isSignup ? (
          <>
            <input type="hidden" name="intent" value="signup" />
            {acceptedTerms ? (
              <input type="hidden" name="acceptTerms" value="on" />
            ) : null}
          </>
        ) : null}
        <Button
          type="submit"
          variant="secondary"
          className="h-12 w-full gap-3 rounded-xl"
          disabled={busy || !canSubmitSignup}
        >
          <GoogleIcon size={20} />
          {googlePending ? "Redirecting…" : "Continue with Google"}
        </Button>
      </form>

      <div className="flex items-center gap-3" role="separator" aria-label="or">
        <div className="h-px flex-1 bg-border" />
        <span className="text-[11px] font-semibold tracking-[1.2px] text-text-muted uppercase">
          or email
        </span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <form action={formAction} className="flex flex-col gap-4">
        <Input
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
        />
        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
          minLength={8}
          placeholder={mode === "signup" ? "At least 8 characters" : undefined}
        />
        {isSignup ? (
          <Input
            label="Confirm password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
          />
        ) : null}

        {isSignup ? (
          <input
            type="hidden"
            name="acceptTerms"
            value={acceptedTerms ? "on" : ""}
          />
        ) : null}

        {mode === "login" ? (
          <div className="-mt-1 flex justify-end">
            <Link
              href="/forgot-password"
              className="text-[13px] font-medium text-text-secondary transition-colors hover:text-text-primary"
            >
              Forgot password?
            </Link>
          </div>
        ) : null}

        {error ? (
          <p
            className="rounded-xl border border-error-500/30 bg-error-500/10 px-3.5 py-2.5 text-[14px] leading-5 text-error-500"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <Button
          type="submit"
          className="h-12 w-full rounded-xl"
          disabled={busy || !canSubmitSignup}
        >
          {pending
            ? mode === "login"
              ? "Logging in…"
              : "Creating account…"
            : mode === "login"
              ? "Log in"
              : "Create account"}
        </Button>
      </form>

      {isSignup ? (
        <p className="flex items-start gap-2.5 rounded-xl border border-border bg-surface px-3.5 py-3 text-[13px] leading-[1.5] text-text-secondary">
          <GoogleDriveIcon size={18} className="mt-0.5 shrink-0" />
          <span>
            Platform login only — connect{" "}
            <span className="font-medium text-text-primary">Google Drive</span>{" "}
            after signup. Drive scopes are never requested here.
          </span>
        </p>
      ) : (
        <p className="flex items-center justify-center gap-2 text-[13px] text-text-muted">
          <GoogleDriveIcon size={14} className="shrink-0 opacity-90" />
          Drive accounts connect from your dashboard
        </p>
      )}

      <p className="text-center text-[14px] text-text-secondary">
        {mode === "login" ? (
          <>
            New here?{" "}
            <Link
              href="/signup"
              className="font-semibold text-text-primary underline-offset-2 hover:underline"
            >
              Sign up
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-text-primary underline-offset-2 hover:underline"
            >
              Log in
            </Link>
          </>
        )}
      </p>
    </div>
  );
}

function TermsCheckbox({
  id,
  checked,
  onChange,
}: {
  id: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label
      htmlFor={id}
      className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
        checked
          ? "border-brand-mint/50 bg-brand-mint/10"
          : "border-border bg-background hover:border-text-muted"
      }`}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        required
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-4 shrink-0 rounded border-border accent-[var(--sd-brand-mint)]"
      />
      <span className="text-[13px] leading-[1.5] text-text-secondary">
        I agree to the{" "}
        <Link
          href="/terms"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-text-primary underline-offset-2 hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link
          href="/privacy"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-text-primary underline-offset-2 hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          Privacy Policy
        </Link>
        <span className="text-error-500"> *</span>
      </span>
    </label>
  );
}
