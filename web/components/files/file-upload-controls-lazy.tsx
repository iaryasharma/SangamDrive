"use client";

import dynamic from "next/dynamic";
import type { AccountStorageRow } from "@/features/storage/types";

const FileUploadControls = dynamic(
  () =>
    import("@/components/files/file-upload-controls").then(
      (m) => m.FileUploadControls,
    ),
  {
    ssr: false,
    loading: () => (
      <div
        className="h-11 w-40 animate-pulse rounded-md bg-border/80"
        aria-hidden
      />
    ),
  },
);

type Props = {
  accounts: AccountStorageRow[];
  lockedAccountId?: string;
  disabled?: boolean;
};

export function FileUploadControlsLazy(props: Props) {
  return <FileUploadControls {...props} />;
}
