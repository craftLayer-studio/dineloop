import type { Metadata, Viewport } from "next";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "./globals.css";
import { Providers } from "./providers";

const site = process.env.APP_URL || "https://dineloop.craftlayer.store";
const description =
  "QR table ordering, kitchen display, cafeteria counters, pay by UPI, and a consented guest CRM with loyalty, spin-the-wheel and WhatsApp offers. Live demo for Indian restaurants, cafes and campuses.";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "DineLoop: QR ordering that brings guests back", template: "%s · DineLoop" },
  description,
  applicationName: "DineLoop",
  keywords: [
    "QR ordering",
    "kitchen display",
    "cafeteria",
    "campus canteen",
    "UPI",
    "restaurant CRM",
    "WhatsApp marketing",
    "India",
  ],
  authors: [{ name: "CraftLayer Studio", url: "https://craftlayer.store" }],
  creator: "CraftLayer Studio",
  publisher: "CraftLayer Studio",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: site,
    siteName: "DineLoop",
    title: "DineLoop: QR ordering that brings guests back",
    description,
    images: [{ url: "/demo/dineloop-intro.jpg", width: 1920, height: 1080, alt: "DineLoop demo intro" }],
    videos: [{ url: "/demo/dineloop-intro.mp4", width: 1920, height: 1080, type: "video/mp4" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "DineLoop: QR ordering that brings guests back",
    description,
    images: ["/demo/dineloop-intro.jpg"],
  },
  robots: { index: true, follow: true },
  category: "restaurant software",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#201A18",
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
