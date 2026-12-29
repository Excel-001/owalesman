"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { MEASUREMENTS, itemText, waLink, type Product } from "@/lib/shared";
import { addToBag } from "./bag";
import { Heart } from "./cards";
import { Clip, WatchVideo } from "./Clip";
import { Icon } from "./icons";

export function Gallery({ images, video, name }: { images: string[]; video: string; name: string }) {
  const [at, setAt] = useState(0);
  const zoom = useRef<HTMLDialogElement>(null);
  // The video comes first, then the photos.
  const items = video ? [video, ...images] : images;
  const watching = Boolean(video) && at === 0;
  const photo = video ? at : at + 1;
  const go = (n: number) => setAt((n + items.length) % items.length);
  if (!items.length) return <div className="gallery" />;
  return (
    <div className="gallery">
      {items.length > 1 && (
        <div className="thumbs">
          {items.map((src, i) => (
            <button key={src} aria-label={video && i === 0 ? "Video" : `Photo ${video ? i : i + 1} of ${images.length}`} aria-current={i === at} onClick={() => setAt(i)}>
              {video && i === 0 ? <>{images[0] && <Image src={images[0]} alt="" fill sizes="80px" />}<span><Icon name="play" size={20} fill /></span></> : <Image src={src} alt="" fill sizes="80px" />}
            </button>
          ))}
        </div>
      )}
      <div className="main-shot">
        {watching ? <Clip id={video} poster={images[0]} name={name} sizes="(max-width: 991px) 100vw, 540px" eager /> : <button className="zoom" aria-label="Enlarge photo" onClick={() => zoom.current?.showModal()}>
          <Image src={items[at]} alt={`${name}, photo ${photo}`} fill sizes="(max-width: 991px) 100vw, 540px" preload={at === 0} />
        </button>}
        {video && !watching && <WatchVideo id={video} poster={images[0]} name={name} compact />}
        {items.length > 1 && (
          <>
            <button className="round prev" aria-label="Previous" onClick={() => go(at - 1)}><Icon name="left" size={18} /></button>
            <button className="round next" aria-label="Next" onClick={() => go(at + 1)}><Icon name="right" size={18} /></button>
          </>
        )}
      </div>
      <dialog ref={zoom} className="lightbox" aria-label={name} onClick={() => zoom.current?.close()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {!watching && <img src={items[at]} alt={`${name}, photo ${photo}`} loading="lazy" />}
        <button className="icon-btn" aria-label="Close"><Icon name="close" /></button>
      </dialog>
    </div>
  );
}

export function BuyBox({ p, whatsapp }: { p: Product; whatsapp: string }) {
  const [size, setSize] = useState(p.sizes.length === 1 ? p.sizes[0] : "");
  const [custom, setCustom] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [qty, setQty] = useState(1);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);

  /** The chosen piece, or null after showing what is missing. */
  function chosen() {
    const measurements = custom ? Object.fromEntries(Object.entries(values).filter(([, v]) => v.trim())) : {};
    if (custom && Object.keys(measurements).length < 3) return miss("Enter at least three measurements, or choose a standard size.");
    if (custom && Object.values(measurements).some((v) => !/^\d{1,3}(\.\d{1,2})?$/.test(v) || Number(v) === 0)) return miss("Measurements must be numbers in inches, for example 42 or 42.5.");
    if (!custom && p.sizes.length && !size) return miss("Choose a size first.");
    setError("");
    return { id: p.id, slug: p.slug, name: p.name, image: p.images[0] ?? "", price: p.price, qty, size: custom ? "Custom" : size, measurements, note: note.trim() };
  }

  function miss(message: string) {
    setError(message);
    return null;
  }

  function add() {
    const line = chosen();
    if (!line) return;
    addToBag(line);
    setAdded(true);
  }

  function order() {
    const line = chosen();
    if (!line) return;
    window.open(waLink(whatsapp, `Hello, I would like to order:\n\n${itemText(line)}\n\n${window.location.origin}/shop/${p.slug}`)!, "_blank", "noopener");
  }

  if (p.status === "sold_out") return <div className="buy"><p className="notice">This piece is sold out for now.</p><Heart id={p.id} name={p.name} label /></div>;

  return (
    <div className="buy" onChange={() => setAdded(false)}>
      {!custom && p.sizes.length > 0 && (
        <fieldset className="sizes">
          <legend>Size</legend>
          <Link href="/size-guide" className="under">View size guide</Link>
          <div>{p.sizes.map((s) => <label key={s}><input type="radio" name="size" value={s} checked={size === s} onChange={() => { setSize(s); setError(""); }} /><span>{s}</span></label>)}</div>
        </fieldset>
      )}
      <label className="switch"><input type="checkbox" checked={custom} onChange={(e) => { setCustom(e.target.checked); setError(""); }} /><span />Sew to my measurements</label>
      {custom && (
        <div className="measures">
          <p className="muted">In inches. Fill in as many as you can. <Link href="/size-guide" className="under">How to measure</Link></p>
          {MEASUREMENTS.map((m) => (
            <label key={m}>{m}<input inputMode="decimal" maxLength={6} value={values[m] ?? ""} onChange={(e) => setValues({ ...values, [m]: e.target.value })} /></label>
          ))}
        </div>
      )}
      <details className="note">
        <summary>Add a note for the tailor <Icon name="down" size={16} /></summary>
        <textarea aria-label="Note for the tailor" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
      </details>
      {error && <p className="notice bad" role="alert">{error}</p>}
      <div className="add">
        <div className="qty">
          <button type="button" aria-label="One less" onClick={() => { setQty(Math.max(1, qty - 1)); setAdded(false); }}>−</button>
          <output aria-live="polite">{qty}</output>
          <button type="button" aria-label="One more" onClick={() => { setQty(Math.min(20, qty + 1)); setAdded(false); }}>+</button>
        </div>
        <button type="button" className={whatsapp ? "btn wide outline" : "btn wide"} onClick={add}>Add to bag</button>
      </div>
      {whatsapp && <button type="button" className="btn wide" onClick={order}><Icon name="whatsapp" size={19} /> Order on WhatsApp</button>}
      {added && <p className="notice ok" role="status">Added to your bag. <Link href="/cart" className="under">View bag</Link></p>}
      <Heart id={p.id} name={p.name} label />
    </div>
  );
}
