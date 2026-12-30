// Copies photos kept in the database (media table) to Cloudflare R2, then points products, slides and settings at them.
// Safe to run again: copies are checked online first, and the database rows stay as a backup.
// Usage: node --env-file=.env.local scripts/move-photos-to-r2.mjs
import postgres from "postgres";
import { AwsClient } from "aws4fetch";

const e = process.env;
for (const k of ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET", "R2_PUBLIC_URL", "DATABASE_URL"]) if (!e[k]) throw new Error(`${k} is missing from .env.local`);
const base = e.R2_PUBLIC_URL.replace(/\/$/, "");
const r2 = new AwsClient({ accessKeyId: e.R2_ACCESS_KEY_ID, secretAccessKey: e.R2_SECRET_ACCESS_KEY, service: "s3", region: "auto" });
const sql = postgres(e.DATABASE_URL, { prepare: false, max: 1, ssl: "require" });

const rows = await sql`select id, mime, data from media`;
for (const { id, mime, data } of rows) {
  const online = await fetch(`${base}/photos/${id}.webp`, { method: "HEAD" });
  if (!online.ok) {
    const res = await r2.fetch(`https://${e.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${e.R2_BUCKET}/photos/${id}.webp`, {
      method: "PUT", body: new Uint8Array(data), headers: { "Content-Type": mime, "Cache-Control": "public, max-age=31536000, immutable" },
    });
    if (!res.ok) throw new Error(`${id}: ${res.status} ${await res.text()}`);
    const check = await fetch(`${base}/photos/${id}.webp`, { method: "HEAD" });
    if (!check.ok) throw new Error(`${id} uploaded but not reachable at ${base}/photos/${id}.webp`);
  }
}
console.log(`${rows.length} photos are online in R2`);

// Database addresses, and R2 addresses from before photos had their .webp ending.
const fix = (v) => v.replace(/\/media\/([\w-]+)/g, `${base}/photos/$1.webp`).replace(new RegExp(`(${base.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}/photos/[\\w-]+)(?!\\.webp)(?=["\\s]|$)`, "g"), "$1.webp");
await sql.begin(async (tx) => {
  const changed = {};
  for (const [table, key, col] of [["products", "id", "images"], ["slides", "id", "image"], ["settings", "key", "value"], ["orders", "id", "items"]]) {
    changed[table] = 0;
    for (const row of await tx.unsafe(`select ${key} as k, ${col} as v from ${table} where ${col} like '%/media/%' or ${col} like '%/photos/%'`)) {
      const v = fix(row.v);
      if (v !== row.v) { await tx.unsafe(`update ${table} set ${col} = $1 where ${key} = $2`, [v, row.k]); changed[table]++; }
    }
  }
  console.log("links updated:", changed);
});
await sql.end();
