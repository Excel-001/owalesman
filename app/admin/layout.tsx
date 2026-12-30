import type { Metadata } from "next";
import { ServiceWorker } from "@/components/service-worker";

// The installable app is the admin only: the shop itself stays a normal website.
// public/admin.webmanifest names the app and its icons; public/sw.js gives it an offline page.
export const metadata: Metadata = {
  manifest: "/admin.webmanifest",
  // Opens full screen when added to an iPhone home screen. The icon is app/apple-icon.png.
  appleWebApp: { title: "O'walesman Admin", statusBarStyle: "black" },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <>{children}<ServiceWorker /></>;
}
