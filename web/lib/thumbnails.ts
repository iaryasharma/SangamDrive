/** Scale Google Drive thumbnailLink (`…=s220`) to a target size. */
export function scaledThumbnailUrl(
  url: string | null | undefined,
  size: number,
): string | null {
  if (!url) return null;
  if (/=s\d+/.test(url)) {
    return url.replace(/=s\d+/, `=s${size}`);
  }
  if (url.includes("=s")) {
    return `${url}${size}`;
  }
  return url;
}
