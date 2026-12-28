/** Every public page, in one place: the header, footer, sitemap and their test read this. */
export const HEADER_LINKS = [
  { href: "/features", label: "Product" },
  { href: "/solutions", label: "Solutions" },
  { href: "/pricing", label: "Pricing" },
  { href: "/demo", label: "Live demo" },
] as const;

export const FOOTER_GROUPS = [
  {
    title: "Product",
    links: [
      { href: "/features", label: "What it does" },
      { href: "/pricing", label: "Pricing" },
      { href: "/demo", label: "Live demo" },
      { href: "/security", label: "Security" },
    ],
  },
  {
    title: "For",
    links: [
      { href: "/solutions#restaurants", label: "Restaurants" },
      { href: "/solutions#cafes", label: "Cafes" },
      { href: "/solutions#campus", label: "Campus cafeterias" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/contact", label: "Contact" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
      { href: "/refunds", label: "Refunds" },
    ],
  },
] as const;

export const PUBLIC_PATHS = ["/", "/features", "/solutions", "/pricing", "/demo", "/security", "/contact", "/privacy", "/terms", "/refunds"] as const;

export const CONTACT_EMAIL = "dineloop@craftlayer.store";

/** Email link with the subject filled in, so a message lands with its topic. */
export const mailto = (subject: string) => `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`;
