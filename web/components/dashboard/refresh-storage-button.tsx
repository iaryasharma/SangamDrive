"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RefreshStorageButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setError(null);
    try {
      const response = await fetch("/api/storage-summary?refresh=1");
      if (!response.ok) {
        const body = (await response.json()) as {
          error?: { message: string };
        };
        setError(body.error?.message ?? "Could not refresh storage.");
        return;
      }
      startTransition(() => {
        router.refresh();
      });
    } catch {
      setError("Could not refresh storage.");
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant="secondary"
        className="gap-2"
        disabled={pending}
        onClick={refresh}
      >
        <RefreshCw
          className={`size-4 ${pending ? "animate-spin" : ""}`}
          aria-hidden
        />
        {pending ? "Refreshing…" : "Refresh storage"}
      </Button>
      {error ? (
        <p className="text-[13px] text-error-500" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
