"use client";

import {
  File,
  FileArchive,
  FileAudio,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Presentation,
} from "lucide-react";

type FileMimeIconProps = {
  mimeType: string;
  className?: string;
};

export function FileMimeIcon({
  mimeType,
  className = "size-10 text-text-muted",
}: FileMimeIconProps) {
  if (mimeType.startsWith("image/")) {
    return <FileImage className={className} aria-hidden />;
  }
  if (mimeType.startsWith("video/")) {
    return <FileVideo className={className} aria-hidden />;
  }
  if (mimeType.startsWith("audio/")) {
    return <FileAudio className={className} aria-hidden />;
  }
  if (
    mimeType.includes("pdf") ||
    mimeType.includes("document") ||
    mimeType.includes("msword") ||
    mimeType.includes("text/")
  ) {
    return <FileText className={className} aria-hidden />;
  }
  if (
    mimeType.includes("sheet") ||
    mimeType.includes("excel") ||
    mimeType.includes("csv")
  ) {
    return <FileSpreadsheet className={className} aria-hidden />;
  }
  if (
    mimeType.includes("presentation") ||
    mimeType.includes("powerpoint")
  ) {
    return <Presentation className={className} aria-hidden />;
  }
  if (
    mimeType.includes("zip") ||
    mimeType.includes("rar") ||
    mimeType.includes("compressed") ||
    mimeType.includes("tar")
  ) {
    return <FileArchive className={className} aria-hidden />;
  }
  if (
    mimeType.includes("javascript") ||
    mimeType.includes("json") ||
    mimeType.includes("xml") ||
    mimeType.includes("html")
  ) {
    return <FileCode className={className} aria-hidden />;
  }
  return <File className={className} aria-hidden />;
}
