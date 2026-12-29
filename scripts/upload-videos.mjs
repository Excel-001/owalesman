// Puts clips made by scripts/convert-videos.mjs into online storage, under fresh names the site accepts:
// Cloudflare R2 when the R2_ settings are in .env.local, otherwise the Supabase "videos" bucket.
// Usage: node --env-file=.env.local scripts/upload-videos.mjs <folder from convert-videos>
// Prints which name each clip got. Attach one to a product by putting that name in the product's video column.
import { randomInt } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { AwsClient } from "aws4fetch";

const folder = process.argv[2];
if (!folder) throw new Error("Usage: node --env-file=.env.local scripts/upload-videos.mjs <folder>");
const e = process.env;
let upload;
if (e.R2_ACCOUNT_ID && e.R2_ACCESS_KEY_ID && e.R2_SECRET_ACCESS_KEY && e.R2_BUCKET) {
  const r2 = new AwsClient({ accessKeyId: e.R2_ACCESS_KEY_ID, secretAccessKey: e.R2_SECRET_ACCESS_KEY, service: "s3", region: "auto" });
  upload = async (name, body, type) => {
    const res = await r2.fetch(`https://${e.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${e.R2_BUCKET}/${name}`, {
      method: "PUT", body, headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" },
    });
    return res.ok ? null : { message: `${res.status} ${(await res.text()).slice(0, 200)}` };
  };
  console.log(`Uploading to R2 bucket ${e.R2_BUCKET}`);
} else {
  const url = e.SUPABASE_URL || e.NEXT_PUBLIC_SUPABASE_URL;
  const key = e.SUPABASE_SECRET_KEY || e.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Add the R2_ settings (or SUPABASE_SECRET_KEY) to .env.local first.");
  const store = createClient(url, key, { auth: { persistSession: false } }).storage;
  if ((await store.getBucket("videos")).error) {
    const { error } = await store.createBucket("videos", { public: true, fileSizeLimit: "50MB", allowedMimeTypes: ["video/mp4", "image/webp"] });
    if (error && !/exists/i.test(error.message)) throw error;
  }
  const bucket = store.from("videos");
  upload = async (name, body, type) => (await bucket.upload(name, body, { contentType: type, cacheControl: "31536000" })).error;
  console.log("Uploading to the Supabase videos bucket");
}
const letters = "abcdefghijkmnpqrstuvwxyz23456789";
const newId = () => Array.from({ length: 16 }, () => letters[randomInt(letters.length)]).join("");

const done = JSON.parse(await readFile(path.join(folder, "uploaded.json"), "utf8").catch(() => "{}"));
const files = await readdir(folder);
for (const clip of files.filter((f) => f.endsWith(".mp4") && !f.includes(".part"))) {
  const name = clip.replace(/\.mp4$/, "");
  if (done[name]) { console.log(`${name}: already uploaded as ${done[name]}`); continue; }
  const id = newId();
  const send = async (file, as, type) => {
    const error = await upload(as, await readFile(path.join(folder, file)), type);
    if (error) throw new Error(`${as}: ${error.message}`);
  };
  for (const still of files.filter((f) => f.startsWith(`${name}-`) && f.endsWith(".webp"))) await send(still, still.replace(name, id), "image/webp");
  await send(clip, `${id}.mp4`, "video/mp4");
  done[name] = id;
  await writeFile(path.join(folder, "uploaded.json"), JSON.stringify(done, null, 2));
  console.log(`${name}: ${id}`);
}
