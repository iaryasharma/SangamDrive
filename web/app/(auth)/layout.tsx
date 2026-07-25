import { ThemeToggle } from "@/components/theme/theme-toggle";
import { SangamBrandLink } from "@/components/brand/sangam-logo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-col bg-[linear-gradient(180deg,var(--sd-background)_0%,var(--sd-surface)_100%)]">
      <header className="border-b border-border/80 bg-background/70 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <SangamBrandLink markSize={34} wordmarkHeight={30} priority />
          <ThemeToggle />
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 sm:py-14">
        {children}
      </main>
    </div>
  );
}
