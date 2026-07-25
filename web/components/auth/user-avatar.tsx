type UserAvatarProps = {
  name: string;
  initials: string;
  avatarUrl?: string | null;
  size?: number;
  className?: string;
};

/**
 * Auth profile avatar. Uses a plain img so Google/Supabase CDN URLs
 * work without Next image domain churn.
 */
export function UserAvatar({
  name,
  initials,
  avatarUrl,
  size = 40,
  className = "",
}: UserAvatarProps) {
  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- OAuth CDN URLs vary by provider
      <img
        src={avatarUrl}
        alt=""
        width={size}
        height={size}
        className={`shrink-0 rounded-full object-cover ${className}`}
        style={{ width: size, height: size }}
        title={name}
        referrerPolicy="no-referrer"
      />
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full bg-brand-teal font-semibold tracking-wide text-on-dark ${className}`}
      style={{ width: size, height: size, fontSize: Math.max(11, size * 0.32) }}
      aria-hidden
      title={name}
    >
      {initials}
    </div>
  );
}
