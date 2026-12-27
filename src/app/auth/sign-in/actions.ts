"use server";

import { getAuth } from "@/lib/auth/server";
import { redirect } from "next/navigation";

export async function signInWithEmail(_prev: { error: string } | null, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  const { error } = await getAuth().signIn.email({ email, password });
  if (error) {
    const code = "code" in error ? String(error.code ?? "") : "";
    if (code === "invalid_credentials" || /invalid/i.test(error.message ?? "")) {
      return { error: "Wrong email or password." };
    }
    return { error: error.message || "Could not sign in. Try again." };
  }
  redirect("/account");
}

export async function signOutAccount() {
  await getAuth().signOut();
  redirect("/auth/sign-in");
}
