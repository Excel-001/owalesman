import type { Metadata } from "next";
import { AdminNav } from "@/components/admin";
import { brandOf } from "@/components/logo";
import { requireAdmin } from "@/lib/auth";
import { one } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import "../admin.css";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const counts = (await one<Record<string, number>>(`SELECT
    (SELECT COUNT(*)::int FROM orders WHERE status = 'pending') AS orders,
    (SELECT COUNT(*)::int FROM bookings WHERE status = 'new') AS bookings,
    (SELECT COUNT(*)::int FROM messages WHERE read = 0) AS messages`))!;
  return <div className="admin"><AdminNav brand={brandOf(await getSettings())} counts={counts} /><main>{children}</main></div>;
}
