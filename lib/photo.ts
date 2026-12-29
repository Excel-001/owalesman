import "server-only";
import sharp from "sharp";
import { run } from "./db";
import { code } from "./store";
import { publicUrl, put, usesR2 } from "./video-store";

/** Resizes a photo, stores it (in R2 when set up, so Cloudflare serves it fast; otherwise in the database) and returns its address. Tall video frames are cropped from the bottom, so the head is never cut off. */
export async function savePhoto(file: Buffer, product: boolean, keep: "attention" | "top" = "attention") {
  const input = sharp(file, { limitInputPixels: 120_000_000 }).rotate();
  // Product photos are all cropped to the same 4:5 shape so the shop grid lines up.
  const sized = product
    ? input.resize(1200, 1500, { fit: "cover", position: keep })
    : input.resize(1800, 1800, { fit: "inside", withoutEnlargement: true });
  const data = await sized.webp({ quality: 84, alphaQuality: 95 }).toBuffer();
  // The ending tells the homepage slider whether this is a full photo or a cut-out.
  const id = `${code(16).toLowerCase()}${(await sharp(data).stats()).isOpaque ? "-photo" : ""}`;
  if (usesR2()) {
    // The .webp ending matters: Cloudflare only caches addresses that end like a file.
    await put(`photos/${id}.webp`, data, "image/webp");
    return publicUrl(`photos/${id}.webp`)!;
  }
  await run("INSERT INTO media (id, mime, data, created_at) VALUES (?, 'image/webp', ?, ?)", [id, data, new Date().toISOString()]);
  return `/media/${id}`;
}
