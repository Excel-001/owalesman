import "server-only";
import { isIP } from "node:net";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { supabase } from "./supabase";

/** Email addresses allowed into /admin, from ADMIN_EMAILS. Anyone else with a Supabase account is turned away. */
export const adminEmails = () => (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
export const isAdminEmail = (email?: string | null) => Boolean(email && adminEmails().includes(email.toLowerCase()));

type AuthUser = { email?: string | null; email_confirmed_at?: string | null; is_anonymous?: boolean };

/** An admin is a listed address that its owner has proved they control: someone who signs up with an admin's
 *  address but cannot open that inbox never gets in, even if Supabase sign-ups are left open. */
export const isAdminUser = (u?: AuthUser | null) => Boolean(u && !u.is_anonymous && u.email_confirmed_at && isAdminEmail(u.email));

/** The signed-in admin's email, or null. Checked once per request. */
export const adminEmail = cache(async (): Promise<string | null> => {
  const auth = (await supabase()).auth;
  const { data } = await auth.getClaims().catch(() => ({ data: null }));
  // Cheap first look at the signed token; only a listed address is then checked with Supabase.
  if (!isAdminEmail(data?.claims?.email as string | undefined)) return null;
  const { data: fresh } = await auth.getUser().catch(() => ({ data: { user: null } }));
  return isAdminUser(fresh.user) ? fresh.user!.email! : null;
});

export const isAdmin = async () => Boolean(await adminEmail());

/** Every admin page and every admin action calls this first. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

/** The visitor's address, for rate limits. Vercel sets x-vercel-forwarded-for and x-real-ip itself, so a visitor
 *  cannot pick their own address to dodge a limit. Anything that is not a plain IP address is ignored. */
export async function clientIp() {
  const h = await headers();
  for (const name of ["x-vercel-forwarded-for", "x-real-ip", "x-forwarded-for"]) {
    const ip = h.get(name)?.split(",")[0].trim().slice(0, 64);
    if (ip && isIP(ip)) return ip;
  }
  return "local";
}
