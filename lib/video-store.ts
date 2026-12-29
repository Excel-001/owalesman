import "server-only";
import { createClient } from "@supabase/supabase-js";
import { AwsClient } from "aws4fetch";
import { mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { supabaseUrl } from "./supabase";

// Where finished clips and their still frames are kept, first match wins:
// 1. Cloudflare R2, when the R2_ settings are filled in. Free to watch: R2 charges nothing for downloads.
// 2. The public "videos" bucket in Supabase Storage, when SUPABASE_SECRET_KEY is set.
// 3. A folder on this computer.

export const BUCKET = "videos";
const DIR = path.resolve(/* turbopackIgnore: true */ process.env.VIDEO_DIR || "data/videos");
const secret = () => process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const r2 = () => ({
  account: process.env.R2_ACCOUNT_ID ?? "",
  id: process.env.R2_ACCESS_KEY_ID ?? "",
  key: process.env.R2_SECRET_ACCESS_KEY ?? "",
  bucket: process.env.R2_BUCKET ?? "",
  site: (process.env.R2_PUBLIC_URL ?? "").replace(/\/$/, ""),
});
export const usesR2 = () => Object.values(r2()).every(Boolean);
export const usesBucket = () => usesR2() || Boolean(supabaseUrl() && secret());

// R2 speaks the same language as Amazon S3. The keys stay on the server.
let signer: AwsClient | undefined;
async function r2Fetch(name: string, init: RequestInit = {}, query = "") {
  const c = r2();
  signer ??= new AwsClient({ accessKeyId: c.id, secretAccessKey: c.key, service: "s3", region: "auto" });
  const address = `https://${c.account}.r2.cloudflarestorage.com/${c.bucket}/${name.split("/").map(encodeURIComponent).join("/")}${query}`;
  return signer.fetch(address, init);
}

type Item = { name: string; age: number };

function storage() {
  // The secret key can write to Storage, so it stays on the server and never reaches a browser.
  return createClient(supabaseUrl(), secret(), { auth: { persistSession: false, autoRefreshToken: false } }).storage;
}

let ready: Promise<void> | undefined;
/** Makes the bucket the first time it is needed. */
function bucket() {
  ready ??= (async () => {
    const s = storage();
    if (!(await s.getBucket(BUCKET)).error) return;
    const { error } = await s.createBucket(BUCKET, { public: true, fileSizeLimit: "50MB", allowedMimeTypes: ["video/mp4", "image/webp"] });
    if (error && !/exists/i.test(error.message)) throw new Error(`Could not create the ${BUCKET} bucket: ${error.message}`);
  })().catch((error) => {
    ready = undefined;
    throw error;
  });
  return ready.then(() => storage().from(BUCKET));
}

/** The public address of a stored file, or null when files are on this computer. */
export const publicUrl = (name: string) => (usesR2() ? `${r2().site}/${name}` : usesBucket() ? `${supabaseUrl().replace(/\/$/, "")}/storage/v1/object/public/${BUCKET}/${name}` : null);
export const localPath = (name: string) => path.join(DIR, name);

export async function put(name: string, data: Buffer, type: "video/mp4" | "image/webp") {
  if (!usesBucket()) {
    await mkdir(DIR, { recursive: true });
    return writeFile(localPath(name), data);
  }
  // Each name is new, so a year of caching in browsers and on the network is safe.
  if (usesR2()) {
    const res = await r2Fetch(name, { method: "PUT", body: new Uint8Array(data), headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" } });
    if (!res.ok) throw new Error(`Upload of ${name} to R2 failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
    return;
  }
  const { error } = await (await bucket()).upload(name, data, { contentType: type, cacheControl: "31536000", upsert: false });
  if (error) throw new Error(`Upload of ${name} failed: ${error.message}`);
}

export async function get(name: string): Promise<Buffer | null> {
  if (!usesBucket()) return readFile(localPath(name)).catch(() => null);
  if (usesR2()) {
    const res = await r2Fetch(name);
    return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
  }
  const { data } = await (await bucket()).download(name);
  return data ? Buffer.from(await data.arrayBuffer()) : null;
}

export async function has(name: string) {
  if (!usesBucket()) return Boolean(await stat(localPath(name)).catch(() => null));
  if (usesR2()) return (await r2Fetch(name, { method: "HEAD" })).ok;
  return Boolean((await (await bucket()).exists(name)).data);
}

export async function list(): Promise<Item[]> {
  if (!usesBucket()) {
    const names = await readdir(DIR).catch(() => [] as string[]);
    return Promise.all(names.map(async (name) => ({ name, age: Date.now() - (await stat(localPath(name))).mtimeMs })));
  }
  const items: Item[] = [];
  if (usesR2()) {
    let token = "";
    do {
      const res = await r2Fetch("", {}, `?list-type=2${token ? `&continuation-token=${encodeURIComponent(token)}` : ""}`);
      if (!res.ok) throw new Error(`Could not list the R2 bucket: ${res.status}`);
      const xml = await res.text();
      for (const [, body] of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
        const key = /<Key>([^<]*)<\/Key>/.exec(body)?.[1] ?? "";
        const when = /<LastModified>([^<]*)<\/LastModified>/.exec(body)?.[1] ?? "";
        items.push({ name: key.replace(/&amp;/g, "&"), age: Date.now() - Date.parse(when || new Date().toISOString()) });
      }
      token = /<IsTruncated>true<\/IsTruncated>/.test(xml) ? /<NextContinuationToken>([^<]*)</.exec(xml)?.[1] ?? "" : "";
    } while (token);
    return items;
  }
  const store = await bucket();
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await store.list("", { limit: 1000, offset });
    if (error) throw error;
    items.push(...data.map((f) => ({ name: f.name, age: Date.now() - Date.parse(f.created_at ?? new Date().toISOString()) })));
    if (data.length < 1000) return items;
  }
}

export async function remove(names: string[]) {
  if (!names.length) return;
  if (!usesBucket()) return void (await Promise.all(names.map((n) => rm(localPath(n), { force: true }))));
  if (usesR2()) {
    for (const name of names) {
      const res = await r2Fetch(name, { method: "DELETE" });
      if (!res.ok && res.status !== 404) throw new Error(`Could not delete ${name} from R2: ${res.status}`);
    }
    return;
  }
  const { error } = await (await bucket()).remove(names);
  if (error) throw error;
}
