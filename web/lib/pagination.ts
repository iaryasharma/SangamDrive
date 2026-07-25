/** Opaque cursor for name-asc, id-desc file list pages. */

export type FileListCursor = {
  name: string;
  id: string;
};

export function encodeFileListCursor(cursor: FileListCursor): string {
  return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}

export function decodeFileListCursor(raw: string): FileListCursor | null {
  try {
    const parsed = JSON.parse(
      Buffer.from(raw, "base64url").toString("utf8"),
    ) as Partial<FileListCursor>;
    if (
      typeof parsed.name !== "string" ||
      typeof parsed.id !== "string" ||
      !parsed.name ||
      !parsed.id
    ) {
      return null;
    }
    return { name: parsed.name, id: parsed.id };
  } catch {
    return null;
  }
}
