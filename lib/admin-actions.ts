"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { clientIp, isAdminEmail, isAdminUser, requireAdmin } from "./auth";
import { siteUrl } from "./seo";
import { supabase } from "./supabase";
import { allow, isDuplicate, one, run } from "./db";
import { GROUPS } from "./settings";
import { STATUSES, type OrderStatus, type State } from "./shared";
import { markPaid, setOrderStatus } from "./store";
import { clipExists } from "./video";

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const flag = (form: FormData, key: string) => (form.get(key) ? 1 : 0);
const num = (form: FormData, key: string) => Number.parseInt(str(form, key), 10) || 0;
const slugify = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
const refresh = () => revalidatePath("/", "layout");
const photoBase = (process.env.R2_PUBLIC_URL ?? "").replace(/\/$/, "");
const isImage = (v: string) => /^\/(products|hero|media)\/[\w.-]+$/.test(v) || (Boolean(photoBase) && v.startsWith(`${photoBase}/photos/`) && /^[\w-]+(\.webp)?$/.test(v.slice(photoBase.length + 8)));
const imageList = (form: FormData, key: string): string[] => {
  try { return (JSON.parse(str(form, key) || "[]") as unknown[]).filter((v): v is string => typeof v === "string" && isImage(v)); } catch { return []; }
};

export async function signIn(_: State, form: FormData): Promise<State> {
  if (!(await allow(`login:${await clientIp()}`, 8, 15 * 60_000))) return { message: "Too many attempts. Wait 15 minutes and try again." };
  const email = str(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { message: "Enter your email and password." };
  const auth = (await supabase()).auth;
  const { data, error } = await auth.signInWithPassword({ email, password });
  if (error || !data.user) return { message: "That email or password is not correct." };
  if (!isAdminUser(data.user)) {
    await auth.signOut();
    return { message: "That account does not have access to the admin." };
  }
  redirect("/admin");
}

export async function signOut() {
  await (await supabase()).auth.signOut();
  redirect("/admin/login");
}

/** Sends a reset link. Says the same thing whether or not the address has an account. */
export async function sendReset(_: State, form: FormData): Promise<State> {
  const email = str(form, "email").toLowerCase();
  if (!z.email().safeParse(email).success) return { message: "Enter the email address you sign in with." };
  if (!(await allow(`reset:${await clientIp()}`, 3, 60 * 60_000))) return { message: "Too many requests. Wait an hour and try again." };
  if (isAdminEmail(email)) {
    const { error } = await (await supabase()).auth.resetPasswordForEmail(email, { redirectTo: `${siteUrl()}/auth/callback?next=/admin/password` });
    if (error) console.error("Password reset email:", error.message);
  }
  return { ok: true, message: "If that address has access, a link to set a new password is on its way. Open it on this device." };
}

export async function setPassword(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const password = String(form.get("password") ?? "");
  if (password.length < 10) return { message: "Use at least 10 characters.", errors: { password: "At least 10 characters" } };
  if (password !== String(form.get("again") ?? "")) return { message: "The two passwords do not match.", errors: { again: "Does not match" } };
  const { error } = await (await supabase()).auth.updateUser({ password });
  if (error) return { message: error.message };
  return { ok: true, message: "Your new password is saved." };
}

/* Products */

export async function saveProduct(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const id = num(form, "id");
  const name = str(form, "name");
  const price = z.string().regex(/^\d{1,9}$/).safeParse(str(form, "price").replace(/[,\s₦]/g, ""));
  const images = imageList(form, "images");
  const status = z.enum(["active", "sold_out", "draft"]).catch("draft").parse(str(form, "status"));
  const video = str(form, "video");
  const instagram = str(form, "instagram");
  const errors: Record<string, string> = {};
  if (!name) errors.name = "Enter a name";
  if (!price.success || Number(price.data) === 0) errors.price = "Enter a price in naira, numbers only";
  if (!images.length && status !== "draft") errors.images = video ? "Tap a frame from the video, or add a photo" : "Add a video or a photo first, or save as a draft";
  if (video && !(await clipExists(video))) errors.video = "That video is no longer here. Upload it again";
  if (instagram && !/^https:\/\/(www\.)?instagram\.com\/\S+$/.test(instagram)) errors.instagram = "Paste the full link, starting with https://www.instagram.com/";
  if (Object.keys(errors).length) return { message: "Please check the highlighted fields.", errors };

  const slug = slugify(str(form, "slug") || name) || `piece-${Date.now()}`;
  if (await one("SELECT id FROM products WHERE slug = ? AND id != ?", [slug, id])) return { message: "Another product uses that web address.", errors: { slug: "Already in use" } };
  const sizes = [...new Set(str(form, "sizes").split(",").map((s) => s.trim()).filter(Boolean))];
  const values = [slug, name, Number(price.data), num(form, "category_id") || null, num(form, "collection_id") || null, str(form, "short"), str(form, "description"), str(form, "care"),
    JSON.stringify(sizes), JSON.stringify(images), video, instagram, flag(form, "best_seller"), flag(form, "new_arrival"), status, num(form, "sort")];
  if (id) {
    await run("UPDATE products SET slug=?, name=?, price=?, category_id=?, collection_id=?, short=?, description=?, care=?, sizes=?, images=?, video=?, instagram=?, best_seller=?, new_arrival=?, status=?, sort=? WHERE id=?", [...values, id]);
    refresh();
    return { ok: true, message: "Saved." };
  }
  await run("INSERT INTO products (slug,name,price,category_id,collection_id,short,description,care,sizes,images,video,instagram,best_seller,new_arrival,status,sort,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", [...values, new Date().toISOString()]);
  refresh();
  redirect("/admin/products?saved=1");
}

export async function deleteProduct(id: number) {
  await requireAdmin();
  await run("DELETE FROM products WHERE id = ?", [id]);
  refresh();
  redirect("/admin/products");
}

/* Categories and collections */

const TABLES = { categories: "category_id", collections: "collection_id" } as const;
type Table = keyof typeof TABLES;
const table = (value: string): Table => z.enum(["categories", "collections"]).parse(value);

export async function saveNamed(kind: string, _: State, form: FormData): Promise<State> {
  await requireAdmin();
  const t = table(kind);
  const id = num(form, "id");
  const name = str(form, "name");
  const slug = slugify(name);
  if (!slug) return { message: "Enter a name." };
  if (await one(`SELECT id FROM ${t} WHERE slug = ? AND id != ?`, [slug, id])) return { message: "That name is already in use." };
  if (id) await run(`UPDATE ${t} SET name = ?, slug = ?, sort = ? WHERE id = ?`, [name, slug, num(form, "sort"), id]);
  else await run(`INSERT INTO ${t} (name, slug, sort) VALUES (?, ?, ?)`, [name, slug, num(form, "sort")]);
  if (id && t === "collections") await run("UPDATE collections SET show_home = ? WHERE id = ?", [flag(form, "show_home"), id]);
  refresh();
  return { ok: true, message: id ? "Saved." : "Added." };
}

export async function deleteNamed(kind: string, id: number) {
  await requireAdmin();
  const t = table(kind);
  await run(`UPDATE products SET ${TABLES[t]} = NULL WHERE ${TABLES[t]} = ?`, [id]);
  await run(`DELETE FROM ${t} WHERE id = ?`, [id]);
  refresh();
}

/* Orders */

export async function updateOrder(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const id = num(form, "id");
  const order = await one<{ status: OrderStatus; paid_at: string | null; delivery: number | null; subtotal: number }>("SELECT * FROM orders WHERE id = ?", [id]);
  if (!order) return { message: "This order no longer exists." };
  if (order.status === "cancelled") {
    await run("UPDATE orders SET admin_note = ? WHERE id = ?", [str(form, "admin_note"), id]);
    return { ok: true, message: "Note saved." };
  }
  const status = str(form, "status");
  if (!Object.hasOwn(STATUSES, status)) return { message: "Choose a status." };
  await run("UPDATE orders SET admin_note = ? WHERE id = ?", [str(form, "admin_note"), id]);
  const fee = str(form, "delivery").replace(/[,\s₦]/g, "");
  if (!order.paid_at && form.has("delivery")) {
    if (fee && !/^\d{1,8}$/.test(fee)) return { message: "Enter the delivery fee as a number.", errors: { delivery: "Numbers only" } };
    const delivery = fee ? Number(fee) : null;
    await run("UPDATE orders SET delivery = ?, total = GREATEST(0, subtotal + ?) WHERE id = ? AND paid_at IS NULL", [delivery, delivery ?? 0, id]);
  }
  if (status !== order.status) await setOrderStatus(id, status as OrderStatus);
  refresh();
  return { ok: true, message: "Order updated." };
}

export async function markOrderPaid(id: number) {
  await requireAdmin();
  await markPaid(id);
  refresh();
}

/* Bookings, messages, subscribers */

export async function setBooking(id: number, status: string) {
  await requireAdmin();
  const next = z.enum(["new", "confirmed", "done", "cancelled"]).parse(status);
  // OR IGNORE: a cancelled booking cannot be reopened if its time has since been taken.
  // Reopening a cancelled booking is skipped if someone else has since taken that time.
  await run("UPDATE bookings SET status = ? WHERE id = ?", [next, id]).catch((error) => { if (!isDuplicate(error)) throw error; });
  refresh();
}

export async function setMessageRead(id: number, read: boolean) {
  await requireAdmin();
  await run("UPDATE messages SET read = ? WHERE id = ?", [read ? 1 : 0, id]);
  refresh();
}

export async function deleteMessage(id: number) {
  await requireAdmin();
  await run("DELETE FROM messages WHERE id = ?", [id]);
  refresh();
}

export async function removeSubscriber(address: string) {
  await requireAdmin();
  await run("DELETE FROM subscribers WHERE email = ?", [address]);
  refresh();
}

/* Slides and FAQs */

export async function saveSlide(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const id = num(form, "id");
  const title = str(form, "title");
  const image = imageList(form, "image")[0];
  const href = str(form, "href") || "/shop";
  if (!title || !image) return { message: "A slide needs a title and a photo." };
  if (!/^\/(?!\/)/.test(href)) return { message: "The link must start with / and stay on this site, for example /shop." };
  const values = [str(form, "eyebrow"), title, str(form, "sub"), href, image, num(form, "sort"), flag(form, "active")];
  if (id) await run("UPDATE slides SET eyebrow=?, title=?, sub=?, href=?, image=?, sort=?, active=? WHERE id=?", [...values, id]);
  else await run("INSERT INTO slides (eyebrow, title, sub, href, image, sort, active) VALUES (?,?,?,?,?,?,?)", values);
  refresh();
  return { ok: true, message: "Saved." };
}

export async function deleteSlide(id: number) {
  await requireAdmin();
  await run("DELETE FROM slides WHERE id = ?", [id]);
  refresh();
}

export async function saveFaq(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const id = num(form, "id");
  const [q, a] = [str(form, "question"), str(form, "answer")];
  if (!q || !a) return { message: "Enter a question and an answer." };
  if (id) await run("UPDATE faqs SET question = ?, answer = ?, sort = ? WHERE id = ?", [q, a, num(form, "sort"), id]);
  else await run("INSERT INTO faqs (question, answer, sort) VALUES (?, ?, ?)", [q, a, num(form, "sort")]);
  refresh();
  return { ok: true, message: "Saved." };
}

export async function deleteFaq(id: number) {
  await requireAdmin();
  await run("DELETE FROM faqs WHERE id = ?", [id]);
  refresh();
}

/* Settings */

export async function saveSettings(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const group = GROUPS.find((g) => g.id === form.get("group"));
  if (!group) return { message: "Unknown settings group." };
  const errors: Record<string, string> = {};
  const values: [string, string][] = group.fields.map((f) => {
    let value = str(form, f.key).replace(/\r\n/g, "\n");
    if (f.type === "image") value = imageList(form, f.key)[0] ?? "";
    if (f.type === "images") value = JSON.stringify(imageList(form, f.key));
    if (f.type === "check") value = form.get(f.key) ? "1" : "";
    if (f.type === "color" && !/^#[\da-f]{6}$/i.test(value)) errors[f.key] = "Choose a colour";
    if (f.type === "number") {
      value = value.replace(/[,\s₦]/g, "");
      if (value && !/^\d{1,9}$/.test(value)) errors[f.key] = "Numbers only";
    }
    if (["instagram", "tiktok", "facebook", "x"].includes(f.key) && value && !/^https:\/\//.test(value)) errors[f.key] = "Paste the full link, starting with https://";
    if (f.key === "brand" && !value) errors[f.key] = "Enter a brand name";
    if (f.key === "booking_days" && value && !/^[1-7](\s*,\s*[1-7])*$/.test(value)) errors[f.key] = "Use numbers 1 to 7, separated by commas";
    if (f.key === "booking_times" && value && !/^([01]\d|2[0-3]):[0-5]\d(\s*,\s*([01]\d|2[0-3]):[0-5]\d)*$/.test(value)) errors[f.key] = "Use times like 10:00, 14:30";
    return [f.key, value];
  });
  if (Object.keys(errors).length) return { message: "Please check the highlighted fields.", errors };
  for (const [key, value] of values) await run("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [key, value]);
  refresh();
  return { ok: true, message: "Saved. The site is updated." };
}
