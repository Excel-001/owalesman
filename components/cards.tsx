"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { cardsFor } from "@/lib/actions";
import { naira, type Card } from "@/lib/shared";
import { toggleWish, useWishes } from "./bag";
import { Icon } from "./icons";

export function Heart({ id, name, label }: { id: number; name: string; label?: boolean }) {
  const on = useWishes().includes(id);
  return (
    <button type="button" className={label ? "text-btn" : "heart"} aria-pressed={on} aria-label={label ? undefined : `${on ? "Remove" : "Save"} ${name}`} onClick={() => toggleWish(id)}>
      <Icon name="heart" size={label ? 18 : 20} fill={on} />{label && (on ? "Saved to wishlist" : "Add to wishlist")}
    </button>
  );
}

export function ProductCard({ p, sizes = "(max-width: 767px) 50vw, 270px" }: { p: Card; sizes?: string }) {
  return (
    <article className="card">
      <Link href={`/shop/${p.slug}`}>
        <div className="shot">
          {p.images[0] && <Image src={p.images[0]} alt={p.name} fill sizes={sizes} />}
          {p.images[1] && <Image src={p.images[1]} alt="" fill sizes={sizes} className="alt" />}
          {p.status === "sold_out" && <span className="tag">Sold out</span>}
          {p.video && <span className="has-video" aria-label="Has a video"><Icon name="play" size={13} fill /></span>}
        </div>
        <p className="cat">{p.category}</p>
        <h3>{p.name}</h3>
        <p className="price">{naira(p.price)}</p>
      </Link>
      <Heart id={p.id} name={p.name} />
    </article>
  );
}

export function Wishlist() {
  const ids = useWishes();
  const [items, setItems] = useState<Card[] | null>(null);
  const key = ids.join();
  useEffect(() => {
    let live = true;
    cardsFor(key ? key.split(",").map(Number) : []).then((r) => live && setItems(r), () => live && setItems([]));
    return () => { live = false; };
  }, [key]);
  if (!items) return <p className="muted">Loading your wishlist…</p>;
  if (!items.length) return <div className="empty"><p>Nothing saved yet. Tap the heart on any piece to keep it here.</p><Link href="/shop" className="btn">Go to the shop</Link></div>;
  return <div className="grid four">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>;
}
