/** Only fetch media from Google-controlled hosts (SSRF guard). */
export function isAllowedGoogleMediaUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === "googleusercontent.com" ||
      host.endsWith(".googleusercontent.com") ||
      host === "drive.google.com" ||
      host === "www.googleapis.com" ||
      host === "googleapis.com" ||
      host.endsWith(".googleapis.com")
    );
  } catch {
    return false;
  }
}
