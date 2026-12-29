import "server-only";
import { execFile } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { promisify } from "node:util";
import sharp from "sharp";
import { all } from "./db";
import { CLIP_MB, CLIP_SECONDS, isClip } from "./shared";
import { code } from "./store";
import { get, has, list, put, remove } from "./video-store";

// Clips are converted on the server with ffmpeg, then kept by lib/video-store.ts: the Supabase bucket, or a local folder.
// scripts/convert-videos.mjs uses the same settings for videos added in bulk. Keep the two in step.

const run = promisify(execFile);
// The site may be started by an app that does not know where Homebrew puts its programs.
const env = { ...process.env, PATH: `${process.env.PATH ?? ""}:/opt/homebrew/bin:/usr/local/bin` };
const exec = (tool: string, args: string[], options: { timeout: number; maxBuffer?: number }) => run(tool, args, { ...options, env, encoding: "utf8" });
const FRAMES = 12;
// Only real video files, only from this computer. Stops a disguised playlist from reading other files or addresses.
const SAFE = ["-protocol_whitelist", "file", "-format_whitelist", "mov,matroska"];

/** A problem the person uploading can fix. */
export class VideoError extends Error {}

const frameName = (id: string, n: number) => `${id}-${n}.webp`;
export const clipExists = async (id: string) => isClip(id) && has(`${id}.mp4`);

type Probe = { streams?: { codec_type: string; color_transfer?: string }[]; format?: { duration?: string } };

async function probe(file: string): Promise<Probe> {
  const { stdout } = await exec("ffprobe", ["-v", "error", ...SAFE, "-print_format", "json", "-show_format", "-show_streams", file], { timeout: 30_000 });
  return JSON.parse(stdout);
}

/** Saves an upload as an MP4 that plays in every browser, plus still frames to choose a photo from. */
export async function saveClip(body: ReadableStream<Uint8Array>, keepSound: boolean): Promise<string> {
  // Vercel has no video converter. Upload from the admin on a computer with ffmpeg, or use scripts/convert-videos.mjs.
  if (process.env.VERCEL) throw new VideoError("Videos can't be converted on the live site yet. Add this one from the admin on the office computer.");
  const work = await mkdtemp(path.join(tmpdir(), "clip-"));
  try {
    let source = path.join(work, "in.mov");
    let size = 0;
    const limit = new Transform({
      transform(chunk, _, done) {
        size += chunk.length;
        done(size > CLIP_MB * 1024 * 1024 ? new VideoError(`That video is over ${CLIP_MB} MB. Trim it, or export it at 1080p.`) : null, chunk);
      },
    });
    await pipeline(Readable.fromWeb(body as Parameters<typeof Readable.fromWeb>[0]), limit, createWriteStream(source));

    const info = await probe(source).catch((error) => {
      if (error.code === "ENOENT") throw error;
      throw new VideoError("That file could not be read as a video. Use MP4 or MOV.");
    });
    const picture = info.streams?.find((s) => s.codec_type === "video");
    const length = Number(info.format?.duration);
    if (!picture || !(length > 0)) throw new VideoError("That file could not be read as a video. Use MP4 or MOV.");
    if (length > CLIP_SECONDS + 1) throw new VideoError(`That video is ${Math.round(length)} seconds long. Keep it to ${CLIP_SECONDS} seconds or less.`);

    // iPhones record in HDR. Without this step the cloth colours come out grey. Only macOS has this tool.
    if (/^(arib-std-b67|smpte2084)$/.test(picture.color_transfer ?? "")) {
      const plain = path.join(work, "sdr.mov");
      await exec("avconvert", ["--source", source, "--output", plain, "--preset", "Preset1920x1080"], { timeout: 240_000 })
        .then(() => { source = plain; }, (error) => console.error("HDR video kept as it is:", error));
    }

    const sound = keepSound && info.streams!.some((s) => s.codec_type === "audio");
    const id = `${code(16).toLowerCase()}${sound ? "-sound" : ""}`;
    const out = path.join(work, "out.mp4");
    try {
      await exec("ffmpeg", [
        "-v", "error", "-y", ...SAFE, "-i", source, "-map", "0:v:0", ...(sound ? ["-map", "0:a:0", "-c:a", "aac", "-b:a", "128k", "-ac", "2"] : ["-an"]),
        "-vf", "scale=w='trunc(min(iw,if(gt(iw,ih),1280,720))/2)*2':h=-2", "-fpsmax", "30",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "24", "-maxrate", "3M", "-bufsize", "6M", "-pix_fmt", "yuv420p",
        // Drops the date, phone model and location that phones store in the file.
        "-map_metadata", "-1", "-movflags", "+faststart", out,
      ], { timeout: 300_000, maxBuffer: 10 * 1024 * 1024 });

      for (let n = 0; n < FRAMES; n++) {
        const still = path.join(work, `${n}.png`);
        await exec("ffmpeg", ["-v", "error", "-y", ...SAFE, "-ss", String((length * (n + 0.5)) / FRAMES), "-i", source, "-frames:v", "1", still], { timeout: 60_000 });
        // A clip can end a moment before its stated length, which leaves no picture there.
        if (await stat(still).catch(() => null)) await sharp(still).resize(1440, 2560, { fit: "inside", withoutEnlargement: true }).webp({ quality: 88 }).toFile(path.join(work, frameName(id, n)));
      }
      // Frames first: a product can only point at the clip once the clip itself is there.
      for (let n = 0; n < FRAMES; n++) {
        const still = await readFile(path.join(work, frameName(id, n))).catch(() => null);
        if (still) await put(frameName(id, n), still, "image/webp");
      }
      await put(`${id}.mp4`, await readFile(out), "video/mp4");
    } catch (error) {
      await remove((await list()).map((f) => f.name).filter((name) => name.startsWith(id.slice(0, 16)))).catch(() => {});
      throw error;
    }
    await sweep().catch(console.error);
    return id;
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

/** Small previews of the saved frames, ready to show in the admin. */
export async function frames(id: string) {
  const list = await Promise.all(Array.from({ length: FRAMES }, async (_, n) => {
    const data = await get(frameName(id, n));
    return data && { n, src: `data:image/webp;base64,${(await sharp(data).resize({ width: 180 }).webp({ quality: 70 }).toBuffer()).toString("base64")}` };
  }));
  return list.filter((f) => f !== null);
}

export const frame = (id: string, n: number) => (isClip(id) && Number.isInteger(n) && n >= 0 && n < FRAMES ? get(frameName(id, n)) : null);

/** Clears clips that no product has used for a day: replaced, deleted or never saved. */
async function sweep() {
  const used = new Set((await all<{ video: string }>("SELECT video FROM products WHERE video != ''")).map((r) => r.video.slice(0, 16)));
  const old = (await list()).filter((f) => /^[a-z0-9]{16}[-.]/.test(f.name) && !used.has(f.name.slice(0, 16)) && f.age > 86_400_000);
  await remove(old.map((f) => f.name));
}
