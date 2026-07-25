"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  forgotPasswordAction,
  type AuthActionState,
} from "@/features/auth/actions";

const initialState: AuthActionState = { error: null, success: null };

export default function ForgotPasswordPage() {
  const [state, formAction, pending] = useActionState(
    forgotPasswordAction,
    initialState,
  );

  return (
    <div className="w-full max-w-md">
      <div className="rounded-xl border border-border bg-surface-card p-6 shadow-xs sm:p-8">
        <div className="mb-8 flex flex-col gap-3">
          <p className="text-[12px] leading-[1.4] font-semibold tracking-[1.5px] text-text-muted uppercase">
            Account recovery
          </p>
          <h1 className="text-display-sm">Reset password</h1>
          <p className="text-[16px] leading-[1.55] text-text-secondary">
            Enter your email and we&apos;ll send a reset link if an account
            exists.
          </p>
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
          {state.error ? (
            <p
              className="rounded-md border border-error-500/30 bg-error-500/10 px-3 py-2 text-[14px] leading-5 text-error-500"
              role="alert"
            >
              {state.error}
            </p>
          ) : null}
          {state.success ? (
            <p
              className="rounded-md border border-success-500/30 bg-success-500/10 px-3 py-2 text-[14px] leading-5 text-success-500"
              role="status"
            >
              {state.success}
            </p>
          ) : null}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Sending…" : "Send reset link"}
          </Button>
        </form>

        <p className="mt-6 text-center text-[14px] leading-5 text-text-secondary">
          <Link
            href="/login"
            className="font-semibold text-text-primary underline-offset-2 hover:underline"
          >
            Back to log in
          </Link>
        </p>
      </div>
    </div>
  );
}
