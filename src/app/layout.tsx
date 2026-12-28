import type { Metadata, Viewport } from "next";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "./globals.css";
import { PLAN_IDS, PLANS } from "@/domain";
import { Providers } from "./providers";

const site = process.env.APP_URL || "https://dineloop.craftlayer.store";
const title = "DineLoop: QR table ordering for Indian restaurants";
const description =
  "Guests scan the table code, order in the browser and pay by UPI. The kitchen, the floor and the owner work from the same slip. No commission, 14-day free trial.";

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
      offers: PLAN_IDS.map((id) => ({
        "@type": "Offer",
        name: PLANS[id].name,
        price: String(PLANS[id].monthly / 100),
        priceCurrency: "INR",
        url: `${site}/pricing`,
        description: `Billed monthly${PLANS[id].perOutlet ? " per outlet" : ""}, before GST.`,
      })),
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
    "restaurant software India",
    "restaurant loyalty stamps",
    "campus cafeteria ordering",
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
    images: [{ url: "/demo/og.jpg", width: 1200, height: 630, alt: "One slip runs the whole table, beside three dishes from the DineLoop demo menu" }],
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
  themeColor: "#F6F2EB",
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
