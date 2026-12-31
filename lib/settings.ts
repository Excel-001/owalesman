import "server-only";
import { cache } from "react";
import { all } from "./db";
import { waLink } from "./shared";

export type Field = { key: string; label: string; type?: "text" | "area" | "image" | "images" | "number" | "check" | "color"; help?: string; value: string };
export type Group = { id: string; title: string; intro?: string; fields: Field[] };

// Every editable piece of site text lives here, with its default. /admin/settings is generated from this list.
export const GROUPS: Group[] = [
  {
    id: "brand",
    title: "Brand",
    fields: [
      { key: "brand", label: "Brand name", value: "O’walesman" },
      { key: "tagline", label: "Tagline", value: "African native wear for men" },
      { key: "logo_color", label: "Logo colour on light backgrounds", type: "color", value: "#222222" },
      { key: "logo_color_light", label: "Logo colour on dark backgrounds", type: "color", value: "#ffffff" },
      { key: "logo", label: "Replace the logo", type: "image", help: "Only needed if you want a different logo. Use a PNG or WebP with a transparent background.", value: "" },
      { key: "logo_light", label: "Replacement logo for dark backgrounds", type: "image", help: "A white version of the replacement logo.", value: "" },
      { key: "meta_description", label: "Description for Google and link previews", type: "area", value: "Nigerian and African native wear for men, sewn to order in your size or to your own measurements." },
      { key: "announcement", label: "Announcement bar", help: "A short line above the header. Leave empty to hide it.", value: "" },
    ],
  },
  {
    id: "contact",
    title: "Contact",
    intro: "Anything left empty is hidden on the site.",
    fields: [
      { key: "email", label: "Email", value: "" },
      { key: "phone", label: "Phone", value: "" },
      { key: "whatsapp", label: "WhatsApp number", help: "With country code, for example 2348012345678. Orders are sent to this number.", value: "2348136501054" },
      { key: "address", label: "Showroom address", type: "area", help: "In-person fittings can be booked once this is filled in.", value: "55/57 Ayinde Akinmade St\nBolien Mall\nLekki, Eti-Osa\nLagos 106104" },
      { key: "hours", label: "Opening hours", type: "area", value: "Monday: 1pm – 6pm\nTuesday to Thursday: 9am – 6pm\nFriday: 9:30am – 6pm\nSaturday: 9am – 6pm\nSunday: Closed" },
      { key: "instagram", label: "Instagram link", value: "https://www.instagram.com/owales_man/" },
      { key: "tiktok", label: "TikTok link", value: "https://www.tiktok.com/@owales_man" },
      { key: "facebook", label: "Facebook link", value: "" },
      { key: "x", label: "X link", value: "" },
    ],
  },
  {
    id: "payment",
    title: "Payment and delivery",
    intro: "Amounts are in naira, numbers only.",
    fields: [
      { key: "bank_name", label: "Bank name", help: "Bank transfer appears at checkout once all three bank fields are filled in.", value: "" },
      { key: "bank_account_name", label: "Account name", value: "" },
      { key: "bank_account_number", label: "Account number", value: "" },
      { key: "delivery_ng", label: "Delivery fee within Nigeria", type: "number", help: "Leave empty to confirm delivery cost with each customer. Enter 0 for free delivery.", value: "" },
      { key: "delivery_intl", label: "Delivery fee outside Nigeria", type: "number", help: "Leave empty to confirm it with each customer.", value: "" },
      { key: "prices_confirmed", label: "Product names and prices are confirmed", type: "check", help: "Clears the reminder on the dashboard.", value: "" },
    ],
  },
  {
    id: "booking",
    title: "Bookings",
    fields: [
      { key: "booking_days", label: "Days open", help: "Numbers separated by commas. 1 is Monday, 7 is Sunday.", value: "1, 2, 3, 4, 5" },
      { key: "booking_times", label: "Start times", help: "24-hour times separated by commas. Each can be booked once a day.", value: "10:00, 11:00, 12:00, 13:00, 14:00, 15:00, 16:00" },
    ],
  },
  {
    id: "home",
    title: "Homepage",
    fields: [
      { key: "gallery_title", label: "Photo gallery title", value: "Up close" },
      { key: "gallery_sub", label: "Photo gallery subtitle", value: "The trims, panels and stitching that make each piece" },
      { key: "gallery", label: "Gallery photos", type: "images", value: JSON.stringify(["/products/4813.webp", "/products/4818.webp", "/products/4841.webp", "/products/4830.webp", "/products/4829.webp", "/products/4844.webp", "/products/4814.webp", "/products/4845.webp"]) },
      { key: "newsletter_title", label: "Newsletter title", value: "New pieces, before everyone else" },
      { key: "newsletter_text", label: "Newsletter text", type: "area", value: "Leave your email and we will write when a new collection lands." },
    ],
  },
  {
    id: "about",
    title: "About page",
    intro: "Leave an empty line between paragraphs.",
    fields: [
      { key: "about_title", label: "Title", value: "Native wear, made for the man wearing it." },
      { key: "about_quote", label: "Opening statement", type: "area", value: "We make African native wear with clean lines, strong colour and careful finishing, cut for how men dress today." },
      { key: "about_story", label: "Story", type: "area", help: "Who started the brand, when, where and why.", value: "Native wear belongs in every part of a man’s week, not only at weddings and on Fridays. That is the idea behind every piece we make.\n\nWe keep the silhouette familiar and put the work into the details: a panel that changes how fabric falls, a trim that runs from neck to hem, a motif you only see from behind.\n\nEach piece is sewn after you order it, in a standard size or to your own measurements." },
      { key: "about_image", label: "Photo", type: "image", value: "/products/4839.webp" },
    ],
  },
  {
    id: "policies",
    title: "Policies",
    intro: "These are starting drafts. Read each one and make sure it matches how you work. Start a line with ## for a heading.",
    fields: [
      { key: "policy_shipping", label: "Shipping", type: "area", value: "## Making your order\nEach piece is sewn after you order. We will confirm the completion date with you.\n\n## Delivery\nWe deliver within Nigeria and abroad. The delivery fee is shown at checkout, or confirmed with you before you pay.\n\n## Duties\nOrders sent outside Nigeria may attract customs charges in your country. These are paid by the customer." },
      { key: "policy_returns", label: "Returns and adjustments", type: "area", value: "## If something is wrong\nIf your order arrives damaged, or is not what you ordered, contact us with photos as soon as it arrives and we will put it right.\n\n## If the fit is off\nContact us and we will advise on an adjustment.\n\n## Made to your measurements\nPieces sewn to your own measurements cannot be resold, so we cannot accept a return for a change of mind." },
      { key: "policy_privacy", label: "Privacy", type: "area", value: "## What we collect\nYour name, contact details, delivery address, measurements and order history, when you give them to us.\n\n## How we use it\nTo make and deliver your order, answer your messages and, if you subscribe, send you news.\n\n## Payment\nWe arrange payment with you directly. This site never asks for your card details.\n\n## Your choices\nContact us at any time to see, correct or delete the information we hold about you." },
      { key: "policy_terms", label: "Terms", type: "area", value: "## Orders\nAn order is confirmed once payment is received. We will contact you if we cannot fulfil it.\n\n## Prices\nPrices are in Nigerian naira. Delivery is separate unless stated.\n\n## Measurements\nWhen you give us your own measurements, we sew to them. Please check them before you order.\n\n## Colour\nColours can look slightly different from one screen to another." },
    ],
  },
];

const DEFAULTS: Record<string, string> = Object.fromEntries(GROUPS.flatMap((g) => g.fields.map((f) => [f.key, f.value])));

export const getSettings = cache(async (): Promise<Record<string, string>> => {
  const rows = await all<{ key: string; value: string }>("SELECT key, value FROM settings");
  return { ...DEFAULTS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
});

export const list = (value: string) => value.split(",").map((s) => s.trim()).filter(Boolean);
export const amount = (value: string): number | null => (/^\d+$/.test(value.trim()) ? Number(value.trim()) : null);
export const hasBank = (s: Record<string, string>) => Boolean(s.bank_name && s.bank_account_name && s.bank_account_number);
/** A Google Maps link to the showroom, searched by brand and address so it finds the business listing. */
export const directions = (s: Record<string, string>) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.brand.replace(/[’']/g, "")} ${s.address.replace(/\n/g, ", ")}`)}`;
export const whatsappLink = (s: Record<string, string>, text?: string) => waLink(s.whatsapp, text);
