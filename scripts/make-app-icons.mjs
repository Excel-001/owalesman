// Makes the home screen icons for the installable app from the logo emblem.
// Usage: node scripts/make-app-icons.mjs
// Run it again whenever public/brand/emblem-white.svg changes, then commit the PNGs it writes.
import { readFile, mkdir } from "node:fs/promises";
import sharp from "sharp";

const emblem = await readFile(new URL("../public/brand/emblem-white.svg", import.meta.url), "utf8");
const viewBox = emblem.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
const inner = emblem.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");

// The emblem, scaled to `share` of the icon's width and centred on the dark background.
function icon(size, share) {
  const [x, y, w, h] = viewBox;
  const scale = (size * share) / Math.max(w, h);
  const dx = (size - w * scale) / 2 - x * scale;
  const dy = (size - h * scale) / 2 - y * scale;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
      `<rect width="${size}" height="${size}" fill="#111111"/>` +
      `<g transform="translate(${dx} ${dy}) scale(${scale})">${inner}</g></svg>`,
  );
}

const out = [
  // Browsers show these as they are, so the emblem can fill most of the square.
  ["public/icons/icon-192.png", 192, 0.8],
  ["public/icons/icon-512.png", 512, 0.8],
  // Android may crop these to a circle or a rounded square. Only the middle 80% is sure to show.
  ["public/icons/maskable-512.png", 512, 0.66],
  // iPhone rounds the corners itself. Next.js links this file from every page.
  ["app/apple-icon.png", 180, 0.78],
];

await mkdir(new URL("../public/icons", import.meta.url), { recursive: true });
for (const [file, size, share] of out) {
  await sharp(icon(size, share), { density: 300 }).resize(size, size).png({ compressionLevel: 9 }).toFile(new URL(`../${file}`, import.meta.url).pathname);
  console.log(file);
}
