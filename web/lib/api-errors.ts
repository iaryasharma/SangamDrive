export type ApiErrorKind =
  | "drive_quota_exceeded"
  | "drive_rate_limited"
  | "network_error"
  | "reconnect_required"
  | "generic";

export function classifyApiError(input: {
  code?: string | null;
  message?: string | null;
  status?: number | null;
  networkFailed?: boolean;
}): ApiErrorKind {
  if (input.networkFailed) return "network_error";
  const code = (input.code ?? "").toLowerCase();
  const message = (input.message ?? "").toLowerCase();

  if (
    code === "drive_quota_exceeded" ||
    message.includes("storagequotaexceeded") ||
    message.includes("quota exceeded") ||
    message.includes("out of space")
  ) {
    return "drive_quota_exceeded";
  }
  if (
    code === "drive_rate_limited" ||
    input.status === 429 ||
    message.includes("rate limit") ||
    message.includes("userratelimitexceeded")
  ) {
    return "drive_rate_limited";
  }
  if (code === "reconnect_required") return "reconnect_required";
  if (
    message.includes("failed to fetch") ||
    message.includes("networkerror") ||
    message.includes("upload service")
  ) {
    return "network_error";
  }
  return "generic";
}
