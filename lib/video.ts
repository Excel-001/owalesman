import "server-only";
import { execFile } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdir, mkdtemp, readFile, readdir, rename, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { promisify } from "node:util";
import sharp from "sharp";
import { all } from "./db";
import { CLIP_MB, CLIP_SECONDS, isClip } from "./shared";
import { code } from "./store";

// Clips are converted here and kept in a folder next to the database.
// When the site moves to a host without a permanent disk, this is the file to swap for an online video service.

const run = promisify(execFile);
// The site may be started by an app that does not know where Homebrew puts its programs.
const env = { ...process.env, PATH: `${process.env.PATH ?? ""}:/opt/homebrew/bin:/usr/local/bin` };
const exec = (tool: string, args: string[], options: { timeout: number; maxBuffer?: number }) => run(tool, args, { ...options, env, encoding: "utf8" });
const DIR = path.resolve(/* turbopackIgnore: true */ process.env.VIDEO_DIR || "data/videos");
const FRAMES = 12;
// Only real video files, only from this computer. Stops a disguised playlist from reading other files or addresses.
const SAFE = ["-protocol_whitelist", "file", "-format_whitelist", "mov,matroska"];

/** A problem the person uploading can fix. */
export class VideoError extends Error {}

export const clipPath = (id: string) => path.join(DIR, `${id}.mp4`);
const framePath = (id: string, n: number) => path.join(DIR, `${id}-${n}.webp`);
export const clipExists = async (id: string) => isClip(id) && Boolean(await stat(clipPath(id)).catch(() => null));

type Probe = { streams?: { codec_type: string; color_transfer?: string }[]; format?: { duration?: string } };

async function probe(file: string): Promise<Probe> {
  const { stdout } = await exec("ffprobe", ["-v", "error", ...SAFE, "-print_format", "json", "-show_format", "-show_streams", file], { timeout: 30_000 });
  return JSON.parse(stdout);
}

/** Saves an upload as an MP4 that plays in every browser, plus still frames to choose a photo from. */
export async function saveClip(body: ReadableStream<Uint8Array>, keepSound: boolean): Promise<string> {
  // Vercel has no video converter and keeps no files. Videos need an online service there first.
  if (process.env.VERCEL) throw new VideoError("Video uploads are not set up on the live site yet. Add photos for now.");
  await mkdir(DIR, { recursive: true });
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
    const out = path.join(DIR, `${id}.part.mp4`);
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
        if (await stat(still).catch(() => null)) await sharp(still).resize(1440, 2560, { fit: "inside", withoutEnlargement: true }).webp({ quality: 88 }).toFile(framePath(id, n));
      }
      await rename(out, clipPath(id));
    } catch (error) {
      await removeFiles((name) => name.startsWith(id.slice(0, 16)));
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
    const data = await readFile(framePath(id, n)).catch(() => null);
    return data && { n, src: `data:image/webp;base64,${(await sharp(data).resize({ width: 180 }).webp({ quality: 70 }).toBuffer()).toString("base64")}` };
  }));
  return list.filter((f) => f !== null);
}

export const frame = (id: string, n: number) => (isClip(id) && Number.isInteger(n) && n >= 0 && n < FRAMES ? readFile(framePath(id, n)).catch(() => null) : null);

async function removeFiles(match: (name: string) => boolean) {
  await Promise.all((await readdir(DIR)).filter(match).map((name) => rm(path.join(DIR, name), { force: true })));
}

/** Clears clips that no product has used for a day: replaced, deleted or never saved. */
async function sweep() {
  const used = new Set((await all<{ video: string }>("SELECT video FROM products WHERE video != ''")).map((r) => r.video.slice(0, 16)));
  for (const name of await readdir(DIR)) {
    if (!/^[a-z0-9]{16}[-.]/.test(name) || used.has(name.slice(0, 16))) continue;
    const file = path.join(DIR, name);
    if (Date.now() - (await stat(file)).mtimeMs > 86_400_000) await rm(file, { force: true });
  }
}
