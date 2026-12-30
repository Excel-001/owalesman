import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import { ServiceWorker } from "@/components/service-worker";
import { getSettings } from "@/lib/settings";
import "./globals.css";

const outfit = Outfit({ subsets: ["latin", "latin-ext"], variable: "--font" });

// Content is edited in /admin, so pages are always built from the latest data.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const title = `${s.brand} | ${s.tagline}`;
  return {
    metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
    title: { default: title, template: `%s | ${s.brand}` },
    description: s.meta_description,
    openGraph: { title, description: s.meta_description, siteName: s.brand, type: "website", images: ["/products/4827.webp"] },
    // Opens full screen when added to an iPhone home screen. The icon is app/apple-icon.png.
    appleWebApp: { title: "O'walesman", statusBarStyle: "black" },
  };
}

// Colours the browser bar and the installed app's status bar. The rest of the app setup is in app/manifest.ts.
export const viewport: Viewport = { themeColor: "#111111" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={outfit.variable}><body>{children}<ServiceWorker /></body></html>;
}
