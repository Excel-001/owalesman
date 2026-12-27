import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHero } from "@/components/blocks";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "About us", description: "The idea behind our native wear, and how each piece is made." };
const VALUES = [
  ["Sewn to order", "Nothing is cut until you order it, so your piece is made for you."],
  ["Your measurements", "Choose a standard size, or send your own numbers and we sew to them."],
  ["Finishing that shows", "Panels, trims and stitch detail are part of the design, not decoration added later."],
];

export default async function About() {
  const s = await getSettings();
  return (
    <>
      <PageHero title={s.about_title} crumb="About us" />
      {s.about_quote && <div className="quote"><p className="wrap">{s.about_quote}</p></div>}
      <section className="wrap section story">
        {s.about_image && <div className="shot"><Image src={s.about_image} alt={`${s.brand} native wear`} fill sizes="(max-width: 767px) 100vw, 500px" /></div>}
        <div><h2>Our story</h2>{s.about_story.split(/\n+/).filter(Boolean).map((t, i) => <p key={i}>{t}</p>)}<Link href="/shop" className="btn" style={{ marginTop: 14 }}>See the pieces</Link></div>
      </section>
      <section className="wrap section values">{VALUES.map(([t, d]) => <div key={t}><h3>{t}</h3><p>{d}</p></div>)}</section>
    </>
  );
}
