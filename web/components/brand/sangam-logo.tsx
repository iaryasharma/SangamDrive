import Image from "next/image";
import Link from "next/link";

/** Bump when replacing public brand PNGs so Next/Image + browsers drop stale caches. */
export const BRAND_ASSET_VERSION = "20260724c";

const MARK_SRC = `/SangamDrive.png?v=${BRAND_ASSET_VERSION}`;
const WORDMARK_SRC = `/sangamdrive-wordmark.png?v=${BRAND_ASSET_VERSION}`;

type MarkProps = {
  size?: number;
  className?: string;
  priority?: boolean;
};

/** Pictorial confluence mark (current teal / mint / ochre lockup). */
export function SangamMark({ size = 28, className = "", priority }: MarkProps) {
  return (
    <Image
      src={MARK_SRC}
      alt=""
      width={size}
      height={size}
      className={`shrink-0 object-contain ${className}`}
      priority={priority}
      aria-hidden
      sizes={`${size}px`}
      unoptimized
    />
  );
}

type WordmarkProps = {
  height?: number;
  className?: string;
  priority?: boolean;
};

/** Teal “SangamDrive” wordmark lockup. */
export function SangamWordmark({
  height = 30,
  className = "",
  priority,
  onDark = false,
}: WordmarkProps & { onDark?: boolean }) {
  const width = Math.round(height * (1170 / 231));
  return (
    <Image
      src={WORDMARK_SRC}
      alt="SangamDrive"
      width={width}
      height={height}
      className={`object-contain object-left ${onDark ? "brightness-0 invert" : ""} ${className}`}
      priority={priority}
      unoptimized
    />
  );
}

type BrandLinkProps = {
  href?: string;
  markSize?: number;
  wordmarkHeight?: number;
  className?: string;
  /** Show mark only (e.g. compact mobile). */
  markOnly?: boolean;
  priority?: boolean;
  /** Light wordmark for dark surfaces (e.g. footer). */
  onDark?: boolean;
};

/** Header / chrome lockup: mark + wordmark. */
export function SangamBrandLink({
  href = "/",
  markSize = 34,
  wordmarkHeight = 30,
  className = "",
  markOnly = false,
  priority,
  onDark = false,
}: BrandLinkProps) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2.5 ${className}`}
      aria-label="SangamDrive home"
    >
      <SangamMark size={markSize} priority={priority} />
      {markOnly ? null : (
        <SangamWordmark
          height={wordmarkHeight}
          priority={priority}
          onDark={onDark}
        />
      )}
    </Link>
  );
}
