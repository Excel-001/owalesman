import type { NextConfig } from "next";

// Photos uploaded in the admin are kept in Cloudflare R2 and served from this address.
const photos = process.env.R2_PUBLIC_URL ? new URL(process.env.R2_PUBLIC_URL) : null;

const config: NextConfig = {
  serverExternalPackages: ["sharp"],
  turbopack: { root: __dirname },
  images: {
    // search: "" refuses addresses with a ?query, so nobody can make the optimizer resize the same photo endlessly.
    localPatterns: [{ pathname: "/products/**", search: "" }, { pathname: "/hero/**", search: "" }, { pathname: "/media/**", search: "" }],
    remotePatterns: photos ? [{ protocol: "https", hostname: photos.hostname, pathname: "/photos/**", search: "" }] : [],
    // Resized copies are kept for a month. Every photo has a new address, so none goes stale.
    minimumCacheTTL: 2_678_400,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // Ignored on plain http, so it only takes effect on the live https site.
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'" },
        ],
      },
      {
        // The service worker must always be fetched fresh, so a fix reaches every phone at once.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
};

export default config;
