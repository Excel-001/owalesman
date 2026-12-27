import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";
import { categories, collections, products } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/shop", "/booking", "/size-guide", "/about", "/contact", "/faqs", "/shipping", "/returns", "/privacy", "/terms"];
  const [items, cats, cols] = await Promise.all([products(), categories(), collections()]);
  return [
    ...pages,
    ...cats.filter((c) => c.n).map((c) => `/shop?category=${c.slug}`),
    ...cols.filter((c) => c.n).map((c) => `/shop?collection=${c.slug}`),
    ...items.map((p) => `/shop/${p.slug}`),
  ].map((path) => ({ url: siteUrl() + path }));
}
