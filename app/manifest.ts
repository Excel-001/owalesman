import type { MetadataRoute } from "next";

// Lets customers add the shop to their home screen and open it full screen, like an app.
// The icons are made from the logo emblem by scripts/make-app-icons.mjs.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "O'walesman",
    short_name: "O'walesman",
    description: "Nigerian and African native wear for men, sewn to order in your size or to your own measurements.",
    lang: "en",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#111111",
    categories: ["shopping", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
