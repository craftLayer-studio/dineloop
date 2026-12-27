"use server";

import { getAuth } from "@/lib/auth/server";
import { redirect } from "next/navigation";

export async function resetPassword(_prev: { error: string } | null, formData: FormData) {
  const token = String(formData.get("token") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!token) return { error: "This reset link is missing its token. Request a new email." };
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };
  const { error } = await getAuth().resetPassword({ newPassword: password, token });
  if (error) return { error: error.message || "Could not reset the password." };
  redirect("/auth/sign-in");
}
