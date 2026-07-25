/**
 * Safe post-auth redirect helpers.
 */

import { appOriginFromRequest, requireAppUrl } from "@/lib/app-url";

export { appOriginFromRequest, requireAppUrl };
export { safeInternalPath } from "@/lib/auth/safe-path";
