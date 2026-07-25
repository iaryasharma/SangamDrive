import type { User } from "@supabase/supabase-js";

export type AuthProfile = {
  id: string;
  email: string | null;
  /** Display name from OAuth / user_metadata when available. */
  name: string | null;
  /** Avatar URL from OAuth / user_metadata when available. */
  avatarUrl: string | null;
  /** Best label for UI: name → email → fallback. */
  displayName: string;
  initials: string;
};

/**
 * Reads name + avatar from Supabase Auth (Google OAuth fills
 * user_metadata.full_name / avatar_url; email/password may only have email).
 */
export function getAuthProfile(user: User): AuthProfile {
  const meta = user.user_metadata ?? {};
  const name = firstString(
    meta.full_name,
    meta.name,
    meta.display_name,
    meta.preferred_username,
  );
  const avatarUrl = firstString(meta.avatar_url, meta.picture);

  const email = user.email ?? null;
  const displayName =
    name?.trim() ||
    email?.trim() ||
    "Account";

  return {
    id: user.id,
    email,
    name: name?.trim() || null,
    avatarUrl: avatarUrl?.trim() || null,
    displayName,
    initials: initialsFrom(displayName, email),
  };
}

function firstString(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value;
  }
  return null;
}

function initialsFrom(displayName: string, email: string | null): string {
  const source = displayName.includes("@")
    ? (email?.split("@")[0] ?? displayName)
    : displayName;

  const parts = source.split(/[\s._+\-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) ?? "?").toUpperCase();
}
