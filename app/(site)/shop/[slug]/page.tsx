import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Row } from "@/components/blocks";
import { Icon } from "@/components/icons";
import { WatchVideo } from "@/components/Clip";
import { BuyBox, Gallery } from "@/components/product";
import { ldJson, siteUrl } from "@/lib/seo";
import { getSettings, whatsappLink } from "@/lib/settings";
import { naira } from "@/lib/shared";
import { product, products } from "@/lib/store";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await product((await params).slug);
  if (!p) return {};
  return { title: p.name, description: p.short, alternates: { canonical: `/shop/${p.slug}` }, openGraph: { title: p.name, description: p.short, images: p.images.slice(0, 1) } };
}

export default async function ProductPage({ params }: Props) {
  const p = await product((await params).slug);
  if (!p) notFound();
  const s = await getSettings();
  const related = (await products({ collection: p.collection_slug ?? undefined })).filter((r) => r.id !== p.id).slice(0, 4);
  const site = siteUrl();
  const ask = whatsappLink(s, `Hello, I would like to ask about the ${p.name}: ${site}/shop/${p.slug}`);
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.short, image: p.images.map((i) => site + i), brand: { "@type": "Brand", name: s.brand },
    // Prices stay out of search results until they are confirmed in /admin/settings/payment.
    ...(s.prices_confirmed && { offers: { "@type": "Offer", price: p.price, priceCurrency: "NGN", url: `${site}/shop/${p.slug}`, availability: `https://schema.org/${p.status === "active" ? "InStock" : "OutOfStock"}` } }),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(ld)} />
      <nav className="wrap crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href="/shop">Shop</Link> / {p.name}</nav>
      <div className="wrap product">
        <Gallery key={p.id} images={p.images} video={p.video} name={p.name} />
        <div className="info">
          <h1>{p.name}</h1>
          <p className="price">{naira(p.price)}</p>
          <p className="muted">{p.short}</p>
          {p.video && <WatchVideo id={p.video} poster={p.images[0]} name={p.name} />}
          <BuyBox key={p.id} p={p} whatsapp={s.whatsapp} />
          <dl className="specs">
            {p.category && <><dt>Category</dt><dd><Link href={`/shop?category=${p.category_slug}`}>{p.category}</Link></dd></>}
            {p.collection && <><dt>Collection</dt><dd><Link href={`/shop?collection=${p.collection_slug}`}>{p.collection}</Link></dd></>}
            {p.instagram && <><dt>Instagram</dt><dd><a className="under" href={p.instagram} target="_blank" rel="noopener noreferrer">See the post</a></dd></>}
            {ask && <><dt>Questions</dt><dd><a className="under" href={ask} target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a></dd></>}
          </dl>
          <div className="faq" style={{ marginTop: 28 }}>
            {p.description && <details open><summary>Description<Icon name="down" size={18} /></summary><p>{p.description}</p></details>}
            {p.care && <details><summary>Care<Icon name="down" size={18} /></summary><p>{p.care}</p></details>}
            <details><summary>Delivery and returns<Icon name="down" size={18} /></summary><p>Each piece is sewn after you order. Read more about <Link className="under" href="/shipping">shipping</Link> and <Link className="under" href="/returns">returns</Link>.</p></details>
          </div>
        </div>
      </div>
      <Row title="You may also like" items={related} />
    </>
  );
}
