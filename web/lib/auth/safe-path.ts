/**
 * Safe post-auth path helper (no env / Next imports — unit-testable).
 * Rejects open redirects (protocol-relative, external origins, backslash tricks).
 */

const DEFAULT_NEXT = "/dashboard";

/** Allow only same-origin relative paths like `/dashboard` or `/settings?x=1`. */
export function safeInternalPath(next: string | null | undefined): string {
  if (!next) return DEFAULT_NEXT;

  const trimmed = next.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return DEFAULT_NEXT;
  }

  try {
    const resolved = new URL(trimmed, "https://sangamdrive.invalid");
    if (resolved.origin !== "https://sangamdrive.invalid") {
      return DEFAULT_NEXT;
    }
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return DEFAULT_NEXT;
  }
}
