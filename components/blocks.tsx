import Link from "next/link";
import { naira, type Product } from "@/lib/shared";
import { ProductCard } from "./cards";
import { Clip } from "./Clip";
import { Icon } from "./icons";

export function Row({ title, items, more }: { title: string; items: Product[]; more?: string }) {
  if (!items.length) return null;
  return (
    <section className="wrap section">
      <div className="title"><h2>{title}</h2></div>
      <div className="grid four">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      {more && <p className="more"><Link href={more} className="line-link">View more</Link></p>}
    </section>
  );
}

/** Product videos in a row that scrolls sideways. */
export function Clips({ items }: { items: Product[] }) {
  if (!items.length) return null;
  return (
    <section className="wrap section" aria-label="Product videos">
      <div className="title"><h2>Watch the pieces</h2></div>
      <div className="clips">
        {items.map((p) => (
          <article key={p.id}>
            <Clip id={p.video} poster={p.images[0]} name={p.name} sizes="(max-width: 767px) 64vw, 270px" />
            <Link href={`/shop/${p.slug}`}><h3>{p.name}</h3><p className="price">{p.status === "sold_out" ? "Sold out" : naira(p.price)}</p></Link>
          </article>
        ))}
      </div>
    </section>
  );
}

export function PageHero({ title, text, children, crumb }: { title: string; text?: string; children?: React.ReactNode; crumb?: string }) {
  return (
    <>
      <div className="page-hero"><div className="wrap split"><div><h1>{title}</h1>{text && <p>{text}</p>}</div>{children}</div></div>
      <nav className="wrap crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> / {crumb ?? title}</nav>
    </>
  );
}

export function Faqs({ items }: { items: { id: number; question: string; answer: string }[] }) {
  return (
    <div className="faq">
      {items.map((f) => <details key={f.id}><summary>{f.question}<Icon name="down" size={18} /></summary><p>{f.answer}</p></details>)}
    </div>
  );
}

/** Plain text with "## " headings and empty lines between paragraphs. */
export function Prose({ text }: { text: string }) {
  return (
    <div className="prose">
      {text.split("\n").map((line, i) => line.startsWith("## ") ? <h2 key={i}>{line.slice(3)}</h2> : line.trim() ? <p key={i}>{line}</p> : null)}
    </div>
  );
}
