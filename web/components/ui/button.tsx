import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "onColor";

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-primary-500 text-on-primary hover:bg-primary-600 active:bg-primary-700",
  secondary:
    "border border-border bg-background text-text-primary hover:bg-surface-card",
  ghost: "bg-transparent text-text-primary hover:bg-surface-card",
  onColor: "bg-background text-text-primary hover:bg-surface-card",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  children: ReactNode;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      className = "",
      children,
      type = "button",
      ...props
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        className={`inline-flex h-11 items-center justify-center rounded-md px-5 text-[14px] leading-none font-semibold transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${variantClasses[variant]} ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  },
);
