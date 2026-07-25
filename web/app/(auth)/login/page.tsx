import { AuthForm } from "@/components/auth/auth-form";
import { SangamMark } from "@/components/brand/sangam-logo";

export default function LoginPage() {
  return (
    <div className="w-full max-w-[420px]">
      <div className="overflow-hidden rounded-2xl border border-border bg-surface-card shadow-sm">
        <div className="border-b border-border bg-[linear-gradient(135deg,var(--sd-background)_0%,var(--sd-surface)_60%,rgba(155,126,245,0.14)_130%)] px-6 pt-7 pb-6 sm:px-8">
          <div className="mb-4 inline-flex items-center gap-2.5 rounded-full border border-border bg-surface-card/80 px-3 py-1">
            <SangamMark size={20} />
            <span className="text-[11px] font-semibold tracking-[1.2px] text-text-muted uppercase">
              Platform login
            </span>
          </div>
          <h1 className="text-[28px] leading-[1.15] font-semibold tracking-[-0.03em] text-text-primary sm:text-[32px]">
            Welcome back
          </h1>
          <p className="mt-2 text-[15px] leading-[1.55] text-text-secondary">
            Sign in to manage your connected Drive accounts in one place.
          </p>
        </div>
        <div className="px-6 py-6 sm:px-8 sm:py-7">
          <AuthForm mode="login" />
        </div>
      </div>
    </div>
  );
}
