import { one } from "@/lib/db";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const row = await one<{ mime: string; data: ArrayBuffer }>("SELECT mime, data FROM media WHERE id = ?", [(await params).id]);
  if (!row) return new Response("Not found", { status: 404 });
  return new Response(row.data, { headers: { "Content-Type": row.mime, "Cache-Control": "public, max-age=31536000, immutable" } });
}
