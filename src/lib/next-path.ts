const HERE = "https://dineloop.invalid";
const UNSAFE = /[\u0000-\u0020\u007f\\]/;

/**
 * Where to go after signing in. Only a path on this site is accepted, so a link cannot send someone who just signed
 * in to another website. Anything else gives undefined.
 */
export function safeNext(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 300 || UNSAFE.test(value)) return undefined;
  if (!value.startsWith("/") || value.startsWith("//")) return undefined;
  const url = URL.canParse(value, HERE) ? new URL(value, HERE) : undefined;
  if (!url || url.origin !== HERE || url.pathname.startsWith("//") || url.pathname.startsWith("/api/")) return undefined;
  return `${url.pathname}${url.search}${url.hash}`;
}

/** Add a `next` path to a link, when there is one. */
export function withNext(path: string, next: string | undefined): string {
  return next ? `${path}?next=${encodeURIComponent(next)}` : path;
}
