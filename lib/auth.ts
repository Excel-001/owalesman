import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "admin";
const WEEK = 60 * 60 * 24 * 7;

const password = () => process.env.ADMIN_PASSWORD ?? "";
const digest = (value: string) => createHash("sha256").update(value).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

// The password is part of the signature, so changing it signs everyone out.
function sign(expires: string) {
  const secret = process.env.SESSION_SECRET ?? "";
  if (secret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters. See .env.example.");
  return createHmac("sha256", secret).update(`${expires}:${password()}`).digest("hex");
}

export const passwordIsSet = () => password().length >= 10;
export const checkPassword = (given: string) => passwordIsSet() && same(given, password());

export async function startSession() {
  const expires = String(Date.now() + WEEK * 1000);
  (await cookies()).set(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true, sameSite: "lax", secure: (process.env.SITE_URL ?? "").startsWith("https://"), path: "/", maxAge: WEEK,
  });
}

export const endSession = async () => void (await cookies()).delete(COOKIE);

export async function isAdmin(): Promise<boolean> {
  const [expires, signature] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return Boolean(passwordIsSet() && expires && signature && Number(expires) > Date.now() && same(signature, sign(expires)));
}

/** Every admin page and every admin action calls this first. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
}
