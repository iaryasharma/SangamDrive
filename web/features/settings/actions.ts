"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { setDriveViewMode } from "@/features/settings/drive-view-mode";
import { AppError } from "@/lib/errors";
import { requireSessionUser } from "@/lib/auth/session";
import { ensureAppUser } from "@/lib/users";

export type DriveViewModeActionState = {
  error: string | null;
  success: string | null;
  mode: "managed" | "full" | null;
};

const schema = z.object({
  mode: z.enum(["managed", "full"]),
});

export async function updateDriveViewModeAction(
  _prev: DriveViewModeActionState,
  formData: FormData,
): Promise<DriveViewModeActionState> {
  const parsed = schema.safeParse({
    mode: formData.get("mode"),
  });
  if (!parsed.success) {
    return {
      error: "Pick a valid Drive visibility mode.",
      success: null,
      mode: null,
    };
  }

  try {
    const sessionUser = await requireSessionUser();
    await ensureAppUser({
      id: sessionUser.id,
      email: sessionUser.email,
    });
    const mode = await setDriveViewMode(sessionUser.id, parsed.data.mode);
    revalidatePath("/settings");
    revalidatePath("/files");
    revalidatePath("/dashboard");

    return {
      error: null,
      mode,
      success:
        mode === "full"
          ? "Full Drive view enabled. Run Sync from Drive to refresh everything."
          : "SangamDrive folder-only mode enabled. Sync again to drop non-managed file listings.",
    };
  } catch (error) {
    if (error instanceof AppError) {
      return {
        error: error.message,
        success: null,
        mode: null,
      };
    }
    console.error(
      "[updateDriveViewModeAction]",
      error instanceof Error ? error.message : error,
    );
    return {
      error: "Could not update Drive visibility. Try again.",
      success: null,
      mode: null,
    };
  }
}
