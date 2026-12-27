import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { supabase } from "./supabase";

/** Email addresses allowed into /admin, from ADMIN_EMAILS. Anyone else with a Supabase account is turned away. */
export const adminEmails = () => (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
export const isAdminEmail = (email?: string | null) => Boolean(email && adminEmails().includes(email.toLowerCase()));

/** The signed-in admin's email, or null. */
export async function adminEmail(): Promise<string | null> {
  const { data } = await (await supabase()).auth.getClaims().catch(() => ({ data: null }));
  const email = data?.claims?.email as string | undefined;
  return isAdminEmail(email) ? email! : null;
}

export const isAdmin = async () => Boolean(await adminEmail());

/** Every admin page and every admin action calls this first. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
}
