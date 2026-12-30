"use server";

import { z } from "zod";
import { clientIp } from "./auth";
import { all, allow, run } from "./db";
import { getSettings, hasBank, list } from "./settings";
import { MEASUREMENTS, type Order, type OrderItem, type State } from "./shared";
import { code, deliveryFee, newToken, orderBy, products, today } from "./store";

const text = (max: number, label: string) => z.string(`Enter ${label}`).trim().min(1, `Enter ${label}`).max(max, "This is too long");
const optional = (max: number) => z.string().trim().max(max, "This is too long").default("");
const email = z.string("Enter a valid email address").trim().toLowerCase().max(200).pipe(z.email("Enter a valid email address"));
const phone = z.string("Enter a valid phone number").trim().regex(/^[+\d][\d\s()-]{6,20}$/, "Enter a valid phone number");

function fail(error: z.ZodError): State {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
  return { message: "Please check the highlighted fields.", errors };
}

const BUSY: State = { message: "Too many attempts. Please wait a few minutes and try again." };
const limit = async (name: string, max: number) => allow(`${name}:${await clientIp()}`, max, 15 * 60_000);
const fields = (form: FormData) => Object.fromEntries([...form].filter(([, v]) => typeof v === "string"));
// A hidden field people never see. Anything filled in came from a bot.
const isBot = (form: FormData) => Boolean(form.get("company_website"));

/* Newsletter and contact */

export async function subscribe(_: State, form: FormData): Promise<State> {
  if (isBot(form)) return { ok: true, message: "You are on the list." };
  const parsed = email.safeParse(form.get("email"));
  if (!parsed.success) return { message: "Enter a valid email address." };
  if (!(await limit("subscribe", 5))) return BUSY;
  await run("INSERT INTO subscribers (email, created_at) VALUES (?, ?) ON CONFLICT DO NOTHING", [parsed.data, new Date().toISOString()]);
  return { ok: true, message: "You are on the list." };
}

export async function sendMessage(_: State, form: FormData): Promise<State> {
  const thanks: State = { ok: true, message: "Your message has been sent. We will reply by email." };
  if (isBot(form)) return thanks;
  const parsed = z.object({ name: text(120, "your name"), email, subject: text(160, "a subject"), body: text(4000, "your message") }).safeParse(fields(form));
  if (!parsed.success) return fail(parsed.error);
  if (!(await limit("message", 5))) return BUSY;
  const m = parsed.data;
  await run("INSERT INTO messages (name, email, subject, body, created_at) VALUES (?,?,?,?,?)", [m.name, m.email, m.subject, m.body, new Date().toISOString()]);
  return thanks;
}

/* Bookings */

export async function freeTimes(date: string): Promise<string[]> {
  // Only real calendar dates: 2027-02-31 would otherwise roll over to 3 March and dodge the one-booking-per-slot rule.
  const noon = new Date(`${date}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(noon.getTime()) || noon.toISOString().slice(0, 10) !== date) return [];
  // The same window the booking page offers: from tomorrow up to 35 days ahead (Nigeria time).
  const last = new Date(new Date(`${today()}T12:00:00Z`).getTime() + 35 * 86_400_000).toISOString().slice(0, 10);
  if (date <= today() || date > last) return [];
  const s = await getSettings();
  const weekday = String(noon.getUTCDay() || 7);
  if (!list(s.booking_days).includes(weekday)) return [];
  const taken = new Set((await all<{ time: string }>("SELECT time FROM bookings WHERE date = ? AND status != 'cancelled'", [date])).map((r) => r.time));
  return list(s.booking_times).filter((t) => !taken.has(t));
}

export async function book(_: State, form: FormData): Promise<State> {
  const parsed = z.object({
    type: z.enum(["Style consultation", "Measurement session", "Order fitting"], "Choose a session"),
    mode: z.enum(["In person", "Video call"], "Choose how to meet"),
    name: text(120, "your name"), email, phone, date: z.string("Choose a date").max(10), time: z.string("Choose a time").min(1, "Choose a time").max(5), note: optional(1000),
  }).safeParse(fields(form));
  if (!parsed.success) return fail(parsed.error);
  const b = parsed.data;
  if (b.mode === "In person" && !(await getSettings()).address) return { message: "In-person sessions are not open yet. Please choose a video call.", errors: { mode: "Choose a video call" } };
  if (!(await limit("book", 5))) return BUSY;
  const gone: State = { message: "That time is no longer free. Please choose another.", errors: { time: "Choose another time" } };
  if (!(await freeTimes(b.date)).includes(b.time)) return gone;
  const ref = `B-${code(6)}`;
  // The slot index rejects a second booking for the same time.
  const saved = await run("INSERT INTO bookings (ref, type, mode, name, email, phone, date, time, note, created_at) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING",
    [ref, b.type, b.mode, b.name, b.email, b.phone, b.date, b.time, b.note, new Date().toISOString()]);
  if (!saved.rowsAffected) return gone;
  return { ok: true, message: `Your session is requested for ${b.date} at ${b.time} (Nigeria time). Your reference is ${ref}. We will contact you to confirm.` };
}

/* Orders */

async function insertOrder(o: Omit<Order, "id" | "ref" | "token" | "admin_note" | "status" | "paid_at" | "created_at">): Promise<Order> {
  const ref = `OW-${code(7)}`;
  const token = newToken();
  const now = new Date().toISOString();
  await run("INSERT INTO orders (ref, token, name, email, phone, address, city, state, country, note, items, subtotal, delivery, total, method, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
    [ref, token, o.name, o.email, o.phone, o.address, o.city, o.state, o.country, o.note, JSON.stringify(o.items), o.subtotal, o.delivery, o.total, o.method, now]);
  return (await orderBy("ref", ref))!;
}

async function methodAllowed(method: string) {
  if (method === "bank") return hasBank(await getSettings());
  return method === "arrange";
}

const Lines = z.array(z.object({
  id: z.number().int(), qty: z.number().int().min(1).max(20), size: z.string().max(30),
  measurements: z.record(z.string(), z.string().regex(/^\d{1,3}(\.\d{1,2})?$/)), note: z.string().max(500),
})).min(1).max(40);

export async function placeOrder(_: State, form: FormData): Promise<State> {
  const parsed = z.object({
    name: text(120, "your name"), email, phone, address: text(300, "your address"), city: text(100, "your city"), state: text(100, "your state or region"),
    country: text(80, "your country"), note: optional(1000), method: z.enum(["bank", "arrange"], "Choose how to pay"), cart: z.string().max(100_000),
  }).safeParse(fields(form));
  if (!parsed.success) return fail(parsed.error);
  const o = parsed.data;

  let raw: unknown;
  try { raw = JSON.parse(o.cart); } catch { raw = null; }
  const lines = Lines.safeParse(raw);
  if (!lines.success) return { message: "Something in your bag could not be read. Please remove it and add it again." };
  if (!(await methodAllowed(o.method))) return { message: "That payment option is not available.", errors: { method: "Choose another option" } };
  if (!(await limit("order", 10))) return BUSY;

  // Prices always come from the database, never from the browser.
  const found = new Map((await products({ ids: [...new Set(lines.data.map((l) => l.id))] })).map((p) => [p.id, p]));
  const items: OrderItem[] = [];
  for (const line of lines.data) {
    const p = found.get(line.id);
    if (!p || p.status !== "active") return { message: `${p?.name ?? "An item in your bag"} is no longer available. Please remove it to continue.` };
    const measurements = Object.fromEntries(Object.entries(line.measurements).filter(([k]) => (MEASUREMENTS as readonly string[]).includes(k)));
    const custom = Object.keys(measurements).length > 0;
    if (!custom && p.sizes.length && !p.sizes.includes(line.size)) return { message: `Please choose a size again for ${p.name}.` };
    items.push({ kind: "product", id: p.id, name: p.name, image: p.images[0] ?? "", price: p.price, qty: line.qty, size: custom ? "Custom" : line.size, measurements, note: line.note.trim() });
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const delivery = await deliveryFee(o.country);
  const total = subtotal + (delivery ?? 0);
  const order = await insertOrder({
    name: o.name, email: o.email, phone: o.phone, address: o.address, city: o.city, state: o.state, country: o.country, note: o.note,
    items, subtotal, delivery, total, method: o.method,
  });
  return { ok: true, redirect: `/order/${order.token}`, clearCart: true };
}

export async function trackOrder(_: State, form: FormData): Promise<State> {
  if (!(await limit("track", 15))) return BUSY;
  const order = await orderBy("ref", String(form.get("ref") ?? "").trim().toUpperCase());
  const given = String(form.get("email") ?? "").trim().toLowerCase();
  if (!order || order.email !== given) return { message: "We could not find an order with those details. Check the order number and the email you used." };
  return { ok: true, redirect: `/order/${order.token}` };
}

export async function cardsFor(ids: number[]) {
  const clean = ids.filter(Number.isInteger).slice(0, 100);
  return clean.length ? products({ ids: clean }) : [];
}
