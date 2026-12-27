import { auth } from "@/lib/auth/server";

/** Proxies Managed Better Auth. Staff OTP routes under `/api/auth/otp|verify|logout|me` stay more specific. */
export const { GET, POST, PUT, DELETE, PATCH } = auth.handler();
