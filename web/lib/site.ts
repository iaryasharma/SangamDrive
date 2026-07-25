/**
 * Public site constants for legal pages, footer, and OAuth consent metadata.
 * Override via env when you have a production domain / support inbox.
 */
export const SITE = {
  name: "SangamDrive",
  tagline: "Many Drives. One Sangam.",
  github: "https://github.com/iaryasharma/SangamDrive",
  githubIssues: "https://github.com/iaryasharma/SangamDrive/issues",
  /** Prefer NEXT_PUBLIC_APP_URL; production should always set it. */
  get url() {
    const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
    if (configured) return configured;
    return "http://localhost:3000";
  },
  get supportEmail() {
    return process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || null;
  },
  legalEffectiveDate: "July 24, 2026",
} as const;
