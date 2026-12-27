"use client";

import NextLink from "next/link";
import type { ReactNode } from "react";
import { Theme } from "@astryxdesign/core/theme";
import { LinkProvider } from "@astryxdesign/core/Link";
import { ToastViewport } from "@astryxdesign/core/Toast";
import { defaultThemeSlug, themes } from "../astryx-themes";

/** Astryx theme (DineLoop), Next.js links and the toast viewport for every page. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <Theme theme={themes[defaultThemeSlug]} mode="light">
      <LinkProvider component={NextLink}>
        <ToastViewport position="bottomEnd" maxVisible={3}>
          {children}
        </ToastViewport>
      </LinkProvider>
    </Theme>
  );
}

/** The kitchen display runs dark: less glare on a screen that stays on all service. */
export function DarkTheme({ children }: { children: ReactNode }) {
  return (
    <Theme theme={themes[defaultThemeSlug]} mode="dark">
      {children}
    </Theme>
  );
}
