"use client";

import { createAuthClient } from "@neon/auth/next";

/** Same-origin Neon Auth client. Talks to `/api/auth/*`. */
export const authClient = createAuthClient();
