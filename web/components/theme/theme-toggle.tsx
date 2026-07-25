"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/theme/theme-provider";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { mode, cycleMode } = useTheme();
  const Icon = mode === "dark" ? Moon : Sun;
  const label = mode === "dark" ? "Dark" : "Light";

  return (
    <Button
      type="button"
      variant="ghost"
      className={`gap-2 px-3 ${className}`}
      onClick={cycleMode}
      aria-label={`Theme: ${label}. Click to switch.`}
      title={`Theme: ${label}`}
    >
      <Icon className="size-5 text-text-secondary" aria-hidden />
      <span className="hidden text-[14px] leading-5 font-medium text-text-secondary sm:inline">
        {label}
      </span>
    </Button>
  );
}
