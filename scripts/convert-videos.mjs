// Turns phone videos into small MP4s that play in every browser, plus 12 still frames each to pick product photos from.
// Usage: node scripts/convert-videos.mjs <output folder> <video files...>
// Uses the same settings as lib/video.ts, which does this for videos uploaded in the admin. Keep the two in step.
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";

const exec = promisify(execFile);
const env = { ...process.env, PATH: `${process.env.PATH}:/opt/homebrew/bin:/usr/local/bin` };
const run = (tool, args) => exec(tool, args, { env, maxBuffer: 50 * 1024 * 1024, timeout: 600_000 });
const FRAMES = 12;
const [out, ...files] = process.argv.slice(2);
if (!out || !files.length) throw new Error("Usage: node scripts/convert-videos.mjs <output folder> <video files...>");
await mkdir(out, { recursive: true });

for (const file of files) {
  const name = path.basename(file, path.extname(file)).toLowerCase();
  if (await stat(path.join(out, `${name}.mp4`)).catch(() => null)) { console.log(`${name}: already done`); continue; }
  const work = await mkdtemp(path.join(tmpdir(), "convert-"));
  try {
    const info = JSON.parse((await run("ffprobe", ["-v", "error", "-print_format", "json", "-show_streams", "-show_format", file])).stdout);
    const video = info.streams.find((s) => s.codec_type === "video");
    const length = Number(info.format.duration);
    let source = file;
    // iPhone HDR: macOS converts the colours properly, so cloth does not come out grey.
    if (/^(arib-std-b67|smpte2084)$/.test(video.color_transfer ?? "")) {
      source = path.join(work, "sdr.mov");
      await run("avconvert", ["--source", file, "--output", source, "--preset", "Preset1920x1080"]);
    }
    await run("ffmpeg", ["-v", "error", "-y", "-i", source, "-map", "0:v:0", "-an",
      "-vf", "scale=w='trunc(min(iw,if(gt(iw,ih),1280,720))/2)*2':h=-2", "-fpsmax", "30",
      "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-maxrate", "2500k", "-bufsize", "5000k", "-pix_fmt", "yuv420p",
      "-map_metadata", "-1", "-movflags", "+faststart", path.join(out, `${name}.part.mp4`)]);
    for (let n = 0; n < FRAMES; n++) {
      const still = path.join(work, `${n}.png`);
      await run("ffmpeg", ["-v", "error", "-y", "-ss", String((length * (n + 0.5)) / FRAMES), "-i", source, "-frames:v", "1", still]);
      if (await stat(still).catch(() => null)) await sharp(still).resize(1440, 2560, { fit: "inside", withoutEnlargement: true }).webp({ quality: 88 }).toFile(path.join(out, `${name}-${n}.webp`));
    }
    await exec("mv", [path.join(out, `${name}.part.mp4`), path.join(out, `${name}.mp4`)]);
    const size = (await stat(path.join(out, `${name}.mp4`))).size;
    console.log(`${name}: ${length.toFixed(1)}s, ${(size / 1024 / 1024).toFixed(1)} MB`);
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}
