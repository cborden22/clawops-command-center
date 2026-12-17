// Server-only helpers shared by the server functions in src/lib/*.functions.ts.
import { createClient } from "@supabase/supabase-js";
import { getRequestHeader } from "@tanstack/react-start/server";
import Stripe from "stripe";

export const ALLOWED_ORIGINS = [
  "https://clawops.com",
  "https://www.clawops.com",
  "https://clawops.lovable.app",
];

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

/** Service-role client. Bypasses row-level security: never return its raw results unchecked. */
export function adminClient() {
  return createClient(requireEnv("SUPABASE_URL"), requireEnv("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function bearerToken(): string | null {
  const header = getRequestHeader("Authorization") ?? getRequestHeader("authorization");
  const token = header?.replace(/^Bearer\s+/i, "").trim();
  return token || null;
}

/** The verified caller, or null when the request carries no valid session. */
export async function callerFromRequest(admin = adminClient()) {
  const token = bearerToken();
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

export function stripeClient() {
  return new Stripe(requireEnv("STRIPE_SECRET_KEY"), {
    apiVersion: "2025-08-27.basil",
    httpClient: Stripe.createFetchHttpClient(),
  });
}

/** Where Stripe sends people back to: the calling site when it is ours, else the main site. */
export function returnOrigin(): string {
  const rawOrigin = getRequestHeader("origin") ?? "";
  return ALLOWED_ORIGINS.includes(rawOrigin)
    ? rawOrigin
    : process.env["APP_BASE_URL"] || "https://clawops.com";
}
