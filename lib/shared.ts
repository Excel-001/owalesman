// Types and helpers used in both the browser and the server.

export type Product = {
  id: number; slug: string; name: string; price: number; category: string | null; category_slug: string | null; category_id: number | null;
  collection: string | null; collection_slug: string | null; collection_id: number | null;
  short: string; description: string; care: string; sizes: string[]; images: string[]; video: string; instagram: string;
  best_seller: number; new_arrival: number; status: "active" | "sold_out" | "draft"; sort: number;
};

export type Card = Pick<Product, "id" | "slug" | "name" | "price" | "category" | "images" | "status" | "video">;

/** Limits for product videos, checked in the browser and again on the server. */
export const CLIP_SECONDS = 90;
// Big enough for 20 seconds of iPhone 4K. Only the small converted copy is kept.
export const CLIP_MB = 250;
export const isClip = (v: string) => /^[a-z0-9]{16}(-sound)?$/.test(v);
export const clipHasSound = (id: string) => id.endsWith("-sound");

export type CartLine = {
  id: number; slug: string; name: string; image: string; price: number; qty: number;
  size: string; measurements: Record<string, string>; note: string;
};

export type OrderItem =
  { kind: "product"; id: number; name: string; image: string; price: number; qty: number; size: string; measurements: Record<string, string>; note: string };

export type Order = {
  id: number; ref: string; token: string; name: string; email: string; phone: string; address: string; city: string; state: string; country: string;
  note: string; admin_note: string; items: OrderItem[]; subtotal: number; delivery: number | null;
  total: number; method: Method; status: OrderStatus; paid_at: string | null; created_at: string;
};

export type Method = "bank" | "arrange";
export const METHODS: Record<Method, string> = { bank: "Bank transfer", arrange: "Pay after confirmation" };

export const STATUSES = {
  pending: "Awaiting payment", paid: "Paid", sewing: "In production", shipped: "On its way", delivered: "Delivered", cancelled: "Cancelled",
} as const;
export type OrderStatus = keyof typeof STATUSES;

export const MEASUREMENTS = ["Neck", "Chest", "Waist", "Hips", "Shoulder", "Sleeve", "Top length", "Trouser length", "Thigh", "Height"] as const;

export type State = { ok?: boolean; message?: string; errors?: Record<string, string>; redirect?: string; clearCart?: boolean } | null;

export const waLink = (number: string, text?: string) => {
  const digits = number.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}` : null;
};

/** One item as it appears in a WhatsApp order message. */
export function itemText(item: OrderItem | CartLine) {
  const sizes = Object.entries(item.measurements).map(([k, v]) => `${k} ${v}"`).join(", ");
  return [
    `*${item.name}* x ${item.qty}, ${naira(item.price * item.qty)}`,
    sizes ? `My measurements: ${sizes}` : item.size && `Size: ${item.size}`,
    item.note && `Note: ${item.note}`,
  ].filter(Boolean).join("\n");
}

export const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
export const day = (iso: string) =>
  new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });
