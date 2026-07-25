import type { NextFunction, Request, Response } from "express";
import { createClient } from "@supabase/supabase-js";
import { AppError, errorBody } from "../lib/errors.js";

export type AuthedRequest = Request & {
  userId: string;
  accessToken: string;
};

function getBearerToken(header: string | undefined): string | null {
  if (!header) return null;
  const [scheme, token] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;
  return token;
}

export async function requireSession(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const token = getBearerToken(req.header("authorization"));
    if (!token) {
      res.status(401).json(errorBody("unauthorized", "Missing bearer token."));
      return;
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseAnonKey =
      process.env.SUPABASE_ANON_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      throw new AppError(
        "misconfigured",
        "Upload service auth is not configured.",
        500,
      );
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) {
      res.status(401).json(errorBody("unauthorized", "Invalid session."));
      return;
    }

    (req as AuthedRequest).userId = data.user.id;
    (req as AuthedRequest).accessToken = token;
    next();
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.status).json(errorBody(error.code, error.message));
      return;
    }
    console.error("[requireSession]", error instanceof Error ? error.message : error);
    res.status(500).json(errorBody("internal_error", "Something went wrong."));
  }
}
