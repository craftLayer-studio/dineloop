import type { Metadata, Viewport } from "next";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "https://dineloop.craftlayer.store"),
  title: { default: "DineLoop: QR ordering that brings guests back", template: "%s · DineLoop" },
  description:
    "QR table ordering, kitchen display, pay at the table by UPI, and a consented guest CRM with loyalty, spin-the-wheel and WhatsApp offers. For Indian restaurants and cafes.",
  applicationName: "DineLoop",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F2B33D",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
