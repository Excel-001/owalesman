import { notFound } from "next/navigation";
import * as views from "@/components/admin-views";
import { requireAdmin } from "@/lib/auth";

type Props = { params: Promise<{ path?: string[] }>; searchParams: Promise<Record<string, string | undefined>> };

export default async function AdminPage({ params, searchParams }: Props) {
  // Checked here as well as in the layout, because a layout does not run again when moving between pages.
  await requireAdmin();
  const [section, id, extra] = (await params).path ?? [];
  const query = await searchParams;
  if (extra) notFound();
  switch (section) {
    case undefined: return <views.Dashboard />;
    case "products": return id ? <views.ProductEdit id={id === "new" ? 0 : Number(id)} /> : <views.Products saved={Boolean(query.saved)} />;
    case "orders": return id ? <views.OrderEdit id={Number(id)} /> : <views.Orders status={query.status} />;
    case "settings": return <views.Settings group={id ?? "brand"} />;
  }
  if (id) notFound();
  switch (section) {
    case "groups": return <views.Groups />;
    case "bookings": return <views.Bookings />;
    case "messages": return <views.Messages />;
    case "subscribers": return <views.Subscribers />;
    case "slides": return <views.Slides />;
    case "faqs": return <views.FaqList />;
    default: notFound();
  }
}
