import "server-only";
import { whatsappLink } from "./settings";

export const siteUrl = () => (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/** Safe to place inside a script tag. */
export const ldJson = (data: object) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });

/** Describes the business to search engines. Only uses details that have been filled in. */
export function storeLd(s: Record<string, string>) {
  const links = [s.instagram, s.tiktok, s.facebook, s.x].filter(Boolean);
  return {
    "@context": "https://schema.org", "@type": s.address ? "ClothingStore" : "Organization",
    name: s.brand, description: s.meta_description, url: siteUrl(), logo: `${siteUrl()}/brand/logo-black.svg`, image: `${siteUrl()}/products/4827.webp`,
    ...(s.email && { email: s.email }),
    ...((s.phone || s.whatsapp) && { telephone: s.phone || `+${s.whatsapp.replace(/\D/g, "")}` }),
    ...(s.address && { address: s.address.replace(/\n/g, ", ") }),
    ...(links.length > 0 && { sameAs: links }),
  };
}

/** A plain guide to the brand for AI assistants, served at /llms.txt. */
export function guide(s: Record<string, string>, pieces: { name: string; slug: string; short: string }[]) {
  const base = siteUrl();
  const whatsapp = whatsappLink(s);
  return [
    `# ${s.brand}`, "", `> ${s.meta_description}`, "",
    "Each piece is sewn after it is ordered, in a standard size or to the customer's own measurements. Orders are confirmed, and payment is arranged, on WhatsApp.", "",
    "## Contact",
    ...[whatsapp && `- WhatsApp: ${whatsapp}`, s.email && `- Email: ${s.email}`, s.address && `- Address: ${s.address.replace(/\n/g, ", ")}`, s.hours && `- Hours: ${s.hours.replace(/\n/g, ", ")}`].filter(Boolean), "",
    "## Pieces", ...pieces.map((p) => `- [${p.name}](${base}/shop/${p.slug}): ${p.short}`), "",
    "## Pages", `- [Shop](${base}/shop)`, `- [Book a fitting](${base}/booking)`, `- [Size guide](${base}/size-guide)`, `- [FAQs](${base}/faqs)`, `- [About](${base}/about)`, `- [Contact](${base}/contact)`, "",
  ].join("\n");
}
