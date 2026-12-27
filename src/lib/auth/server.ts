import { createNeonAuth } from "@neon/auth/next/server";

const DEV_COOKIE_SECRET = "dineloop-dev-neon-auth-cookie-secret-32b";

function authBaseUrl(): string {
  return process.env.NEON_AUTH_BASE_URL || "https://example.neonauth.invalid/neondb/auth";
}

function cookieSecret(): string {
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("NEON_AUTH_COOKIE_SECRET must be at least 32 characters.");
  }
  return DEV_COOKIE_SECRET;
}

/** Managed Better Auth for this Neon branch. Browser calls go through `/api/auth/*`. */
export const auth = createNeonAuth({
  baseUrl: authBaseUrl(),
  cookies: { secret: cookieSecret() },
});
