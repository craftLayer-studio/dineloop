import type { Metadata, Viewport } from "next";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "./globals.css";
import { Providers } from "./providers";

const site = process.env.APP_URL || "https://dineloop.craftlayer.store";
const title = "DineLoop: QR table ordering for Indian restaurants";
const description =
  "Scan the table QR, order from the phone, send the slip to the kitchen, and pay by UPI. Live demo with kitchen display, waiter floor, owner dashboard and campus cafeteria counters.";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "CraftLayer Studio",
      url: "https://craftlayer.store",
      email: "dineloop@craftlayer.store",
    },
    {
      "@type": "WebSite",
      name: "DineLoop",
      url: site,
      description,
      inLanguage: "en-IN",
      publisher: { "@type": "Organization", name: "CraftLayer Studio" },
    },
    {
      "@type": "SoftwareApplication",
      name: "DineLoop",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: site,
      description,
      offers: {
        "@type": "Offer",
        price: "999",
        priceCurrency: "INR",
        description: "Starter plan, billed monthly. The live demo is free to try.",
      },
    },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: title, template: "%s | DineLoop" },
  description,
  applicationName: "DineLoop",
  keywords: [
    "QR code ordering",
    "table QR menu",
    "kitchen display system",
    "UPI pay at table",
    "restaurant CRM India",
    "campus cafeteria ordering",
    "WhatsApp restaurant marketing",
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
    title,
    description,
    images: [{ url: "/demo/og.jpg", width: 1200, height: 630, alt: "Butter chicken from the DineLoop demo menu" }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/demo/og.jpg"],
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
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
