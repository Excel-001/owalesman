import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { isClip } from "@/lib/shared";
import { localPath, publicUrl } from "@/lib/video-store";

/** Sends a clip. From the Supabase bucket, the browser is pointed straight at it, so the video does not pass through this server. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isClip(id)) return new Response("Not found", { status: 404 });
  const remote = publicUrl(`${id}.mp4`);
  if (remote) return new Response(null, { status: 302, headers: { Location: remote, "Cache-Control": "public, max-age=86400" } });

  // On this computer: send the part the browser asks for. Safari will not play video without this.
  const file = localPath(`${id}.mp4`);
  const info = await stat(file).catch(() => null);
  if (!info) return new Response("Not found", { status: 404 });
  const headers: Record<string, string> = { "Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=31536000, immutable" };
  const last = info.size - 1;
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  let start = 0;
  let end = last;
  if (range && (range[1] || range[2])) {
    start = range[1] ? Number(range[1]) : Math.max(0, info.size - Number(range[2]));
    end = range[1] && range[2] ? Math.min(Number(range[2]), last) : last;
    if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${info.size}` } });
    headers["Content-Range"] = `bytes ${start}-${end}/${info.size}`;
  }
  headers["Content-Length"] = String(end - start + 1);
  const stream = Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream;
  return new Response(stream, { status: headers["Content-Range"] ? 206 : 200, headers });
}
