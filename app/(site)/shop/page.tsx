import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/cards";
import { SortSelect } from "@/components/SortSelect";
import { categories, collections, products } from "@/lib/store";

type Search = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const { category, collection, q } = await searchParams;
  if (q) return { title: "Search", robots: { index: false } };
  const [cats, cols] = await Promise.all([categories(), collections()]);
  const cat = cats.find((c) => c.slug === category);
  const col = cols.find((c) => c.slug === collection);
  const name = cat?.name ?? (col && `${col.name} collection`);
  return {
    title: name ? `${name}, native wear for men` : "Shop native wear for men",
    description: `${name ?? "Native sets and tops"} for men, sewn to order in your size or to your own measurements. Order on WhatsApp.`,
    alternates: { canonical: cat ? `/shop?category=${cat.slug}` : col ? `/shop?collection=${col.slug}` : "/shop" },
  };
}

export default async function Shop({ searchParams }: { searchParams: Search }) {
  const raw = await searchParams;
  const get = (k: string) => {
    const v = raw[k];
    return (typeof v === "string" && v.trim().slice(0, 80)) || undefined;
  };
  const now = { category: get("category"), collection: get("collection"), q: get("q"), sort: get("sort") };
  const [items, cats, cols] = await Promise.all([products(now), categories(), collections()]);
  const heading = now.q ? `Results for “${now.q}”` : cats.find((c) => c.slug === now.category)?.name ?? cols.find((c) => c.slug === now.collection)?.name ?? "The shop";
  const plain = !now.category && !now.collection && !now.q;

  return (
    <div className="wrap shop">
      <aside className="filters" aria-label="Filter">
        <h2>Categories</h2>
        <ul>
          <li><Link href="/shop" aria-current={plain ? "page" : undefined}>All pieces</Link></li>
          {cats.filter((c) => c.n).map((c) => <li key={c.id}><Link href={`/shop?category=${c.slug}`} aria-current={now.category === c.slug ? "page" : undefined}>{c.name}</Link></li>)}
        </ul>
        <h2>Collections</h2>
        <ul>{cols.filter((c) => c.n).map((c) => <li key={c.id}><Link href={`/shop?collection=${c.slug}`} aria-current={now.collection === c.slug ? "page" : undefined}>{c.name}</Link></li>)}</ul>
      </aside>
      <div>
        <div className="bar"><h1>{heading}</h1><SortSelect /></div>
        {items.length ? (
          <div className="grid">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        ) : (
          <div className="empty"><p>Nothing here matches that. Try another word or see everything.</p><Link href="/shop" className="btn">See all pieces</Link></div>
        )}
      </div>
    </div>
  );
}
