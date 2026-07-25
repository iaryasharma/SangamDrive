import type { SVGProps } from "react";
import { FcGoogle } from "react-icons/fc";
import { FaGoogleDrive } from "react-icons/fa";

type IconProps = {
  className?: string;
  size?: number;
  title?: string;
  "aria-hidden"?: boolean | "true" | "false";
};

/** Multicolor Google “G” via react-icons Flat Color. */
export function GoogleIcon({
  className,
  size = 20,
  title,
  "aria-hidden": ariaHidden,
}: IconProps) {
  const hidden = ariaHidden ?? (title ? undefined : true);
  return (
    <FcGoogle
      className={className}
      size={size}
      aria-hidden={hidden}
      role={title ? "img" : undefined}
      title={title}
    />
  );
}

/**
 * Multicolor Google Drive triangle (official brand colors).
 * FA’s `FaGoogleDrive` is monochrome — see `GoogleDriveMonoIcon`.
 */
export function GoogleDriveIcon({
  className,
  size = 20,
  title,
  "aria-hidden": ariaHidden,
  ...props
}: IconProps & Omit<SVGProps<SVGSVGElement>, "ref">) {
  const hidden = ariaHidden ?? (title ? undefined : true);
  return (
    <svg
      viewBox="0 0 16 14"
      width={size}
      height={size}
      className={className}
      aria-hidden={hidden}
      role={title ? "img" : undefined}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <path fill="#0066DA" d="M2.5 13.5 0 9.1 5.5.5 8 4.9 2.5 13.5Z" />
      <path fill="#00A94F" d="M5.5.5h5.5L16 9.1l-2.5 4.4L5.5.5Z" />
      <path fill="#FFBA00" d="M2.5 13.5h11L16 9.1H0l2.5 4.4Z" />
    </svg>
  );
}

/** Monochrome FA Drive — tint with `text-*` / `currentColor`. */
export function GoogleDriveMonoIcon({
  className,
  size = 20,
  title,
  "aria-hidden": ariaHidden,
}: IconProps) {
  const hidden = ariaHidden ?? (title ? undefined : true);
  return (
    <FaGoogleDrive
      className={className}
      size={size}
      aria-hidden={hidden}
      role={title ? "img" : undefined}
      title={title}
    />
  );
}
