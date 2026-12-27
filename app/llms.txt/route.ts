import { guide } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { products } from "@/lib/store";

export async function GET() {
  const [s, pieces] = await Promise.all([getSettings(), products()]);
  return new Response(guide(s, pieces), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
