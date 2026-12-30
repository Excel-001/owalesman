import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { all, one, run, type Value } from "./db";
import { amount, getSettings } from "./settings";
import type { Order, OrderItem, OrderStatus, Product } from "./shared";

const PRODUCT = `SELECT p.*, c.name AS category, c.slug AS category_slug, k.name AS collection, k.slug AS collection_slug
  FROM products p LEFT JOIN categories c ON c.id = p.category_id LEFT JOIN collections k ON k.id = p.collection_id`;

type Raw = Omit<Product, "sizes" | "images"> & { sizes: string; images: string };
const parse = (r: Raw): Product => ({ ...r, sizes: JSON.parse(r.sizes), images: JSON.parse(r.images) });

export type Filter = { category?: string; collection?: string; q?: string; sort?: string; isNew?: boolean; best?: boolean; video?: boolean; ids?: number[]; drafts?: boolean; limit?: number };

const SORTS: Record<string, string> = { "price-asc": "p.price ASC", "price-desc": "p.price DESC", name: "p.name ASC", newest: "p.created_at DESC, p.id DESC" };

export async function products(f: Filter = {}): Promise<Product[]> {
  const where: string[] = [];
  const args: Value[] = [];
  if (!f.drafts) where.push("p.status != 'draft'");
  if (f.category) where.push("c.slug = ?"), args.push(f.category);
  if (f.collection) where.push("k.slug = ?"), args.push(f.collection);
  if (f.isNew) where.push("p.new_arrival = 1");
  if (f.best) where.push("p.best_seller = 1");
  if (f.video) where.push("p.video != ''");
  if (f.ids) where.push(`p.id IN (${f.ids.map(() => "?").join(",") || "NULL"})`), args.push(...f.ids);
  if (f.q) {
    const like = `%${f.q.replace(/[\\%_]/g, "\\$&")}%`;
    where.push("(p.name LIKE ? ESCAPE '\\' OR p.short LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\')");
    args.push(like, like, like);
  }
  // Own keys only: ?sort=constructor must not reach the query.
  const order = f.sort && Object.hasOwn(SORTS, f.sort) ? SORTS[f.sort] : "p.sort ASC, p.id ASC";
  const sql = `${PRODUCT} ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY ${order} ${f.limit ? `LIMIT ${Number(f.limit)}` : ""}`;
  return (await all<Raw>(sql, args)).map(parse);
}

export async function product(slug: string) {
  const row = await one<Raw>(`${PRODUCT} WHERE p.slug = ? AND p.status != 'draft'`, [slug]);
  return row && parse(row);
}

export async function productById(id: number) {
  const row = await one<Raw>(`${PRODUCT} WHERE p.id = ?`, [id]);
  return row && parse(row);
}

export type Named = { id: number; slug: string; name: string; sort: number; show_home?: number; n: number };
export const categories = () => all<Named>(`SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status != 'draft')::int AS n FROM categories c ORDER BY sort, id`);
export const collections = () => all<Named>(`SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.collection_id = c.id AND p.status != 'draft')::int AS n FROM collections c ORDER BY sort, id`);

type RawOrder = Omit<Order, "items"> & { items: string };
const parseOrder = (r: RawOrder): Order => ({ ...r, items: JSON.parse(r.items) as OrderItem[] });
export async function orderBy(column: "id" | "ref" | "token", value: Value) {
  const row = await one<RawOrder>(`SELECT * FROM orders WHERE ${column} = ?`, [value]);
  return row && parseOrder(row);
}
export async function orders(status?: string) {
  const rows = status
    ? await all<RawOrder>("SELECT * FROM orders WHERE status = ? ORDER BY id DESC LIMIT 500", [status])
    : await all<RawOrder>("SELECT * FROM orders ORDER BY id DESC LIMIT 500");
  return rows.map(parseOrder);
}

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const code = (length: number) => Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
export const newToken = () => randomBytes(24).toString("base64url");
export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });

export async function deliveryFee(country: string): Promise<number | null> {
  const s = await getSettings();
  return amount(country === "Nigeria" ? s.delivery_ng : s.delivery_intl);
}

/** Safe to call more than once: only the first call has any effect. */
export async function markPaid(id: number) {
  await run("UPDATE orders SET status = CASE status WHEN 'pending' THEN 'paid' ELSE status END, paid_at = ? WHERE id = ? AND paid_at IS NULL", [new Date().toISOString(), id]);
}

export async function setOrderStatus(id: number, status: OrderStatus) {
  if (status === "paid") return markPaid(id);
  await run("UPDATE orders SET status = ? WHERE id = ? AND status != 'cancelled'", [status, id]);
}
