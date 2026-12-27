"use server";

import { getAuth } from "@/lib/auth/server";
import { appUrl } from "@/server/app-url";

export async function requestPasswordReset(_prev: { error?: string; sent?: boolean } | null, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Enter your email address." };
  const origin = await appUrl();
  const { error } = await getAuth().requestPasswordReset({
    email,
    redirectTo: `${origin}/auth/reset-password`,
  });
  if (error) return { error: error.message || "Could not send a reset email." };
  return { sent: true };
}
