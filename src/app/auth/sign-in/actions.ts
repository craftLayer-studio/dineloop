"use server";

import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth/server";
import { safeNext, withNext } from "@/lib/next-path";
import { closeWorkspace, endSession } from "@/server/session";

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
  // A demo sign-in on this device would otherwise win over the account that just signed in.
  await endSession();
  redirect(safeNext(formData.get("next")) ?? "/app");
}

/** Sign out of the account here. With a `next` path, the sign-in page that follows leads back to it. */
export async function signOutAccount(formData: FormData) {
  await getAuth().signOut();
  await closeWorkspace();
  redirect(withNext("/auth/sign-in", safeNext(formData.get("next"))));
}
