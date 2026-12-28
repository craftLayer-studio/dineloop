const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * True for a write sent by a page on another site. Browsers always label such requests with Sec-Fetch-Site or
 * Origin; a request with neither (curl, a health check) carries no ambient cookies, so it is not a CSRF risk.
 */
export function isForeignWrite(method: string, headers: Headers, appUrl: string | undefined): boolean {
  if (SAFE_METHODS.has(method.toUpperCase())) return false;
  const site = headers.get("sec-fetch-site");
  if (site) return site !== "same-origin" && site !== "none";
  const origin = headers.get("origin");
  if (!origin) return false;
  const allowed = new Set([`https://${headers.get("host")}`, `http://${headers.get("host")}`]);
  if (appUrl) allowed.add(new URL(appUrl).origin);
  return !allowed.has(origin);
}
