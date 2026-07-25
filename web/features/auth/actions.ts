"use server";

import { redirect } from "next/navigation";
import { requireAppUrl } from "@/lib/app-url";
import { createClient } from "@/lib/supabase/server";
import {
  emailPasswordSchema,
  forgotPasswordSchema,
  signupSchema,
  updateEmailSchema,
  updatePasswordSchema,
} from "./schemas";

export type AuthActionState = {
  error: string | null;
  success: string | null;
};

const initialFields = { error: null, success: null };

function mapAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("already registered") || lower.includes("already been registered")) {
    return "An account with this email already exists. Try logging in instead.";
  }
  if (lower.includes("invalid login credentials")) {
    return "Email or password is incorrect. Check your details and try again.";
  }
  if (lower.includes("email not confirmed")) {
    return "Confirm your email before logging in. Check your inbox for the link.";
  }
  if (lower.includes("rate limit")) {
    return "Too many signup emails just now. Wait a minute, or log in if you already have an account.";
  }
  return "Something went wrong. Please try again in a moment.";
}

export async function signUpAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signupSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    acceptTerms: formData.get("acceptTerms"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid input",
      success: null,
    };
  }

  const supabase = await createClient();
  const appUrl = requireAppUrl();

  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${appUrl}/auth/callback?next=/dashboard`,
    },
  });

  if (error) {
    console.error("[signUpAction]", error.message, error.status);
    return { error: mapAuthError(error.message), success: null };
  }

  redirect("/dashboard");
}

export async function signInAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = emailPasswordSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid input",
      success: null,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { error: mapAuthError(error.message), success: null };
  }

  redirect("/dashboard");
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function forgotPasswordAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid input",
      success: null,
    };
  }

  const supabase = await createClient();
  const appUrl = requireAppUrl();

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${appUrl}/auth/callback?next=/settings`,
  });

  if (error) {
    return { error: mapAuthError(error.message), success: null };
  }

  return {
    error: null,
    success:
      "If an account exists for that email, we sent a reset link. Check your inbox.",
  };
}

export async function updateEmailAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = updateEmailSchema.safeParse({
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid email",
      success: null,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "You must be signed in.", success: null };
  }

  if (user.email === parsed.data.email) {
    return { error: "That is already your email address.", success: null };
  }

  const appUrl = requireAppUrl();
  const { error } = await supabase.auth.updateUser(
    { email: parsed.data.email },
    { emailRedirectTo: `${appUrl}/auth/callback?next=/settings` },
  );

  if (error) {
    return { error: mapAuthError(error.message), success: null };
  }

  return {
    error: null,
    success:
      "Check your inbox to confirm the new email. Your current email stays active until then.",
  };
}

export async function updatePasswordAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = updatePasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid password",
      success: null,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "You must be signed in.", success: null };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { error: mapAuthError(error.message), success: null };
  }

  return {
    error: null,
    success: "Password updated. Use it the next time you sign in.",
  };
}

export async function signInWithGoogleAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  // Signup page sends intent=signup — require terms acceptance
  if (formData.get("intent") === "signup") {
    const accepted = formData.get("acceptTerms");
    if (accepted !== "on" && accepted !== "true") {
      return {
        error: "You must agree to the Terms and Privacy Policy to continue.",
        success: null,
      };
    }
  }

  const supabase = await createClient();
  const appUrl = requireAppUrl();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${appUrl}/auth/callback?next=/dashboard`,
      // Platform login only — no Drive scopes here.
      queryParams: {
        access_type: "online",
        prompt: "select_account",
      },
    },
  });

  if (error) {
    return { error: mapAuthError(error.message), success: null };
  }

  if (data.url) {
    redirect(data.url);
  }

  return { ...initialFields, error: "Could not start Google sign-in." };
}
