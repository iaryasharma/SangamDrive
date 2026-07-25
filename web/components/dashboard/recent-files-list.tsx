"use client";

import Link from "next/link";
import { useState } from "react";
import { FileMimeIcon } from "@/components/files/file-mime-icon";
import type { PublicFile } from "@/features/files/service";
import { formatBytes } from "@/lib/format";

type RecentFilesListProps = {
  files: PublicFile[];
};

export function RecentFilesList({ files }: RecentFilesListProps) {
  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-text-primary">
          Recent Activity
        </h2>
        <Link
          href="/files"
          className="text-[13px] font-semibold text-text-secondary underline-offset-2 hover:text-text-primary hover:underline"
        >
          View all activity →
        </Link>
      </div>

      {files.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface p-6 text-center">
          <p className="text-[15px] leading-[1.55] text-text-secondary">
            No files yet. Sync from Drive or upload.
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {files.map((file) => (
            <li key={file.id}>
              <Link
                href="/files"
                className="flex flex-col overflow-hidden rounded-xl border border-transparent bg-surface-card transition-colors hover:border-border hover:bg-surface"
              >
                <div className="aspect-[4/3] bg-surface-strong/50">
                  <RecentThumb file={file} />
                </div>
                <div className="px-2.5 py-2.5">
                  <p className="truncate text-[13px] font-medium text-text-primary">
                    {file.name}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-text-muted">
                    {formatBytes(file.sizeBytes)}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function RecentThumb({ file }: { file: PublicFile }) {
  const [failed, setFailed] = useState(false);
  const src = `/api/files/${file.id}/thumbnail?size=220`;
  if (failed) {
    return (
      <div className="flex size-full items-center justify-center">
        <FileMimeIcon mimeType={file.mimeType} className="size-10 text-text-muted" />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      className="size-full object-cover"
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
