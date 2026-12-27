import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: ["/admin", "/api", "/order", "/cart", "/checkout"] }, sitemap: `${siteUrl()}/sitemap.xml` };
}
