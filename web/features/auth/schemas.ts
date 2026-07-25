import { z } from "zod";

const TERMS_REQUIRED = "You must agree to the Terms and Privacy Policy";

export const emailPasswordSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters"),
});

export const signupSchema = emailPasswordSchema
  .extend({
    confirmPassword: z.string().min(8, "Confirm your password"),
    acceptTerms: z
      .string({ error: TERMS_REQUIRED })
      .refine((value) => value === "on" || value === "true", {
        message: TERMS_REQUIRED,
      }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().email("Enter a valid email address"),
});

export const updateEmailSchema = z.object({
  email: z.string().email("Enter a valid email address"),
});

export const updatePasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type EmailPasswordInput = z.infer<typeof emailPasswordSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
