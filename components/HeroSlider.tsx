"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "./icons";

export type Slide = { id: number; eyebrow: string; title: string; sub: string; href: string; image: string };

export function HeroSlider({ slides }: { slides: Slide[] }) {
  const [at, setAt] = useState(0);
  const go = (n: number) => setAt((n + slides.length) % slides.length);
  const two = (n: number) => String(n).padStart(2, "0");
  const many = slides.length > 1;

  return (
    <section className="hero" aria-roledescription="carousel" aria-label="Featured pieces"
      onKeyDown={(e) => { if (e.key === "ArrowLeft") go(at - 1); if (e.key === "ArrowRight") go(at + 1); }}>
      {slides.map((s, i) => (
        <div key={s.id} className="slide" data-active={i === at} inert={i !== at} aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`}>
          {/* Studio shots (the starting /hero photos, or uploads with a background) fill the panel; transparent cut-outs stand on it. */}
          <div className={`stage ${/-photo(\.webp)?$/.test(s.image) || s.image.startsWith("/hero/") ? "full" : ""}`}>
            {/* Already sized and compressed. eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.image} alt={s.title} fetchPriority={i === 0 ? "high" : "low"} />
          </div>
          <div className="hero-card">
            {s.eyebrow && <p className="eyebrow">{s.eyebrow}</p>}
            {i === 0 ? <h1>{s.title}</h1> : <h2>{s.title}</h2>}
            {s.sub && <p className="sub">{s.sub}</p>}
            <Link href={s.href} className="btn light">Shop now <Icon name="arrow" size={16} /></Link>
          </div>
        </div>
      ))}
      {many && (
        <>
          <button className="round prev" aria-label="Previous slide" onClick={() => go(at - 1)}><Icon name="left" size={18} /></button>
          <button className="round next" aria-label="Next slide" onClick={() => go(at + 1)}><Icon name="right" size={18} /></button>
          <div className="bars">
            {slides.map((s, i) => (
              <button key={s.id} aria-label={`Show ${s.title}`} aria-current={i === at} onClick={() => setAt(i)}>
                {/* The bar's own animation is the timer, so pausing it on hover pauses the slider. */}
                <i key={`${at}`} data-state={i < at ? "done" : i === at ? "on" : "off"} onAnimationEnd={() => i === at && go(at + 1)} />
              </button>
            ))}
            <span aria-hidden>{two(at + 1)} / {two(slides.length)}</span>
          </div>
        </>
      )}
    </section>
  );
}
