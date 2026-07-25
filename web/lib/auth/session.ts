import { createClient } from "@/lib/supabase/server";
import { AppError } from "@/lib/errors";

export async function requireSessionUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new AppError("unauthorized", "You must be signed in.", 401);
  }

  return user;
}
