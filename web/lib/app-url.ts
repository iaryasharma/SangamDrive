/**
 * Canonical public app origin.
 * Production fails closed when NEXT_PUBLIC_APP_URL is missing/invalid.
 */

const LOCAL_FALLBACK = "http://localhost:3000";

export function requireAppUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new Error("invalid protocol");
      }
      return url.origin;
    } catch {
      if (process.env.NODE_ENV === "production") {
        throw new Error(
          "NEXT_PUBLIC_APP_URL is invalid. Set an absolute http(s) origin.",
        );
      }
    }
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "NEXT_PUBLIC_APP_URL is required in production (fail closed).",
    );
  }

  return LOCAL_FALLBACK;
}

/**
 * Origin for redirects. Prefer configured app URL; in production never
 * trust Host / request URL alone.
 */
export function appOriginFromRequest(request: Request): string {
  try {
    return requireAppUrl();
  } catch {
    if (process.env.NODE_ENV === "production") {
      // Surface misconfiguration rather than open-redirect via Host.
      throw new Error("NEXT_PUBLIC_APP_URL is required in production.");
    }
    return new URL(request.url).origin;
  }
}
