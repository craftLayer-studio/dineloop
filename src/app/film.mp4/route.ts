import { onWorkers } from "@/server/db/client";
import { fileResponse } from "@/server/byte-range";
import { logError } from "@/server/log";

export const dynamic = "force-dynamic";

const FILE = "/demo/dineloop-intro.mp4";

/** The film of the landing page, in parts when the browser asks for parts. */
export async function GET(request: Request) {
  // Next's own server already answers Range for the static file.
  if (!onWorkers()) return new Response(null, { status: 307, headers: { Location: FILE } });

  const { getCloudflareContext } = await import("@opennextjs/cloudflare");
  const { env } = await getCloudflareContext({ async: true });
  const asset = await env.ASSETS?.fetch(new URL(FILE, request.url).href);
  if (!asset?.ok) {
    logError("film is missing", new Error(`Static files answered ${asset?.status ?? "nothing"}`));
    return new Response(null, { status: 404 });
  }
  const etag = asset.headers.get("etag");
  return fileResponse(request.headers, await asset.arrayBuffer(), {
    "Content-Type": "video/mp4",
    "Cache-Control": "public, max-age=86400",
    ...(etag ? { ETag: etag } : {}),
  });
}
