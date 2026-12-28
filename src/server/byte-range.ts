/** What a Range header asks of a file: a part (both ends included), nothing we can read, or a part outside the file. */
function readRange(header: string | null, size: number): { start: number; end: number } | "whole" | "outside" {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header ?? "");
  if (!match || (!match[1] && !match[2])) return "whole";
  const [, first, last] = match;
  // "-500" is the last 500 bytes.
  if (!first) return Number(last) === 0 ? "outside" : { start: Math.max(0, size - Number(last)), end: size - 1 };
  const start = Number(first);
  if (last && Number(last) < start) return "whole";
  if (start >= size) return "outside";
  return { start, end: last ? Math.min(Number(last), size - 1) : size - 1 };
}

/**
 * Send a file, or the part of it the browser asked for. Safari plays a video only from a server that answers Range
 * with 206, which Workers static files do not.
 */
export function fileResponse(request: Headers, file: ArrayBuffer, headers: Record<string, string>): Response {
  const size = file.byteLength;
  const base = { ...headers, "Accept-Ranges": "bytes" };
  const older = request.get("if-range");
  const range = older && older !== headers.ETag ? "whole" : readRange(request.get("range"), size);

  if (range === "outside") return new Response(null, { status: 416, headers: { ...base, "Content-Range": `bytes */${size}` } });
  if (range === "whole") return new Response(file, { headers: { ...base, "Content-Length": String(size) } });
  const { start, end } = range;
  return new Response(file.slice(start, end + 1), {
    status: 206,
    headers: { ...base, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
  });
}
