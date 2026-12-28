import { createNeonAuth, type NeonAuth } from "@neon/auth/next/server";

const DEV_COOKIE_SECRET = "dineloop-dev-neon-auth-cookie-secret-32b";
const DEV_AUTH_BASE_URL = "https://example.neonauth.invalid/neondb/auth";

function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

function authBaseUrl(): string {
  const baseUrl = process.env.NEON_AUTH_BASE_URL?.trim();
  if (baseUrl) return baseUrl;
  if (isProduction()) {
    throw new Error("NEON_AUTH_BASE_URL is required in production.");
  }
  return DEV_AUTH_BASE_URL;
}

function cookieSecret(): string {
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (isProduction()) {
    throw new Error("NEON_AUTH_COOKIE_SECRET must be at least 32 characters.");
  }
  return DEV_COOKIE_SECRET;
}

let authInstance: NeonAuth | undefined;

type EmailOtpAnswer = { error: { message?: string } | null };

/** The email code endpoints. The library serves them but leaves them out of its types. */
type EmailOtp = {
  sendVerificationOtp(input: { email: string; type: "email-verification" }): Promise<EmailOtpAnswer>;
  verifyEmail(input: { email: string; otp: string }): Promise<EmailOtpAnswer>;
};

export function getEmailOtp(): EmailOtp {
  return (getAuth() as unknown as { emailOtp: EmailOtp }).emailOtp;
}

/** Managed Better Auth for this Neon branch. Browser calls go through `/api/auth/*`. */
export function getAuth(): NeonAuth {
  if (!authInstance) {
    authInstance = createNeonAuth({
      baseUrl: authBaseUrl(),
      cookies: { secret: cookieSecret() },
    });
  }
  return authInstance;
}
