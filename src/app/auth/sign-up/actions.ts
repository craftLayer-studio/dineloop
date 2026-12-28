"use server";

import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth/server";
import { safeNext } from "@/lib/next-path";
import { endSession } from "@/server/session";

export async function signUpWithEmail(_prev: { error: string } | null, formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!name) return { error: "Enter your name." };
  if (!email) return { error: "Enter your email address." };
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };

  const { error } = await getAuth().signUp.email({ email, name, password });
  if (error) return { error: error.message || "Could not create the account." };
  // A demo sign-in on this device would otherwise win over the new account.
  await endSession();
  redirect(safeNext(formData.get("next")) ?? "/app");
}
