import Image from "next/image";
import Link from "next/link";
import { Clips, Faqs, Row } from "@/components/blocks";
import { HeroSlider, type Slide } from "@/components/HeroSlider";
import { all } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { collections, products } from "@/lib/store";

// Cut-outs made for the starting collections. Any other collection shows its first product photo.
const CUTOUTS: Record<string, string> = { "in-colour": "/hero/4932.webp", "black-and-white": "/hero/tile-noir.webp" };

export default async function Home() {
  const [s, slides, best, fresh, clips, cols, faqs] = await Promise.all([
    getSettings(),
    all<Slide>("SELECT id, eyebrow, title, sub, href, image FROM slides WHERE active = 1 ORDER BY sort, id"),
    products({ best: true, limit: 4 }),
    products({ isNew: true, limit: 4 }),
    products({ video: true, sort: "newest", limit: 8 }),
    collections(),
    all<{ id: number; question: string; answer: string }>("SELECT * FROM faqs ORDER BY sort, id LIMIT 6"),
  ]);
  const shown = cols.filter((c) => c.show_home && c.n);
  const rows = await Promise.all(shown.map((c) => products({ collection: c.slug, limit: 4 })));
  const gallery = JSON.parse(s.gallery || "[]") as string[];
  // Photos that belong to a piece are described by its name.
  const names = new Map((await products()).flatMap((p) => p.images.map((src) => [src, p.name] as const)));

  return (
    <>
      {slides.length ? <HeroSlider slides={slides} /> : <h1 className="wrap plain-title">{s.brand}</h1>}
      <Row title="Best sellers" items={best} />
      <Row title="New arrivals" items={fresh} more="/shop?sort=newest" />
      <Clips items={clips} />

      <section className="wrap section tiles" aria-label="Collections">
        {shown.slice(0, 2).map((c, i) => (
          <Link key={c.id} className="tile" href={`/shop?collection=${c.slug}`}>
            <img src={CUTOUTS[c.slug] ?? rows[i][0].images[0]} className={CUTOUTS[c.slug] ? undefined : "photo"} alt="" loading="lazy" />
            <h2>{c.name}</h2><span className="line-link">Shop now</span>
          </Link>
        ))}
        <Link className="tile blush" href="/booking"><h2>Made to <span>measure</span></h2><p>Book a session and we will take your measurements.</p><span className="line-link">Book now</span></Link>
      </section>

      {shown.map((c, i) => <Row key={c.id} title={c.name} items={rows[i]} more={`/shop?collection=${c.slug}`} />)}

      {gallery.length > 0 && (
        <section className="wrap section">
          <div className="title"><h2>{s.gallery_title}</h2>{s.gallery_sub && <p>{s.gallery_sub}</p>}</div>
          <div className="masonry">{gallery.map((src) => <Image key={src} src={src} alt={names.has(src) ? `Close view of the ${names.get(src)}` : `${s.brand} native wear`} width={1200} height={1500} sizes="(max-width: 767px) 50vw, 280px" />)}</div>
        </section>
      )}

      {faqs.length > 0 && (
        <section className="wrap section">
          <div className="title"><h2>Questions, answered</h2></div>
          <Faqs items={faqs} />
        </section>
      )}
    </>
  );
}
