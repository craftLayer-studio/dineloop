"use server";

import { auth } from "@/lib/auth/server";

export async function requestPasswordReset(_prev: { error?: string; sent?: boolean } | null, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Enter your email address." };
  const origin = process.env.APP_URL || "http://localhost:3101";
  const { error } = await auth.requestPasswordReset({
    email,
    redirectTo: `${origin.replace(/\/$/, "")}/auth/reset-password`,
  });
  if (error) return { error: error.message || "Could not send a reset email." };
  return { sent: true };
}
