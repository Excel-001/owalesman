"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useBag } from "./bag";
import { Icon } from "./icons";
import { Logo, type Brand } from "./logo";

const LEFT = [["Home", "/"], ["Shop", "/shop"], ["Bespoke", "/booking"]];
const RIGHT = [["Size guide", "/size-guide"], ["About us", "/about"]];
const MORE = [["Wishlist", "/wishlist"], ["Track order", "/track"], ["Contact", "/contact"], ["FAQs", "/faqs"]];

export function Header(props: Brand) {
  const path = usePathname();
  const count = useBag().reduce((n, l) => n + l.qty, 0);
  const menu = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLDialogElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => { menu.current?.close(); search.current?.close(); }, [path]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const links = (items: string[][]) => items.map(([label, href]) => (
    <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>
  ));
  // Clicking the dimmed area outside a panel closes it.
  const outside = (e: React.MouseEvent<HTMLDialogElement>) => { if (e.target === e.currentTarget) e.currentTarget.close(); };

  return (
    <header className={`header ${scrolled ? "scrolled" : ""}`}>
      <div className="header-in">
        <button className="icon-btn only-small" aria-label="Open menu" onClick={() => menu.current?.showModal()}><Icon name="menu" size={26} /></button>
        <nav className="nav left" aria-label="Main">{links(LEFT)}</nav>
        <Link href="/" className="logo" aria-label={`${props.brand}, home`}><Logo {...props} row /></Link>
        <div className="right">
          <nav className="nav" aria-label="More">{links(RIGHT)}</nav>
          <button className="icon-btn" aria-label="Search" onClick={() => search.current?.showModal()}><Icon name="search" /></button>
          <Link className="icon-btn only-large" href="/track" aria-label="Track your order"><Icon name="user" /></Link>
          <Link className="icon-btn" href="/cart" aria-label={`Bag, ${count} ${count === 1 ? "item" : "items"}`}><Icon name="bag" />{count > 0 && <b>{count}</b>}</Link>
        </div>
      </div>

      <dialog ref={menu} className="drawer" aria-label="Menu" onClick={outside}>
        <div>
          <button className="icon-btn" aria-label="Close menu" onClick={() => menu.current?.close()}><Icon name="close" /></button>
          <nav>{links([...LEFT, ...RIGHT])}</nav>
          <nav className="small">{links(MORE)}</nav>
        </div>
      </dialog>

      <dialog ref={search} className="search" aria-label="Search" onClick={outside}>
        <form action="/shop" role="search">
          <label htmlFor="q">Search the shop</label>
          <div><input id="q" name="q" type="search" placeholder="Colour, style or name" autoComplete="off" /><button className="btn">Search</button></div>
          <button type="button" className="icon-btn" aria-label="Close search" onClick={() => search.current?.close()}><Icon name="close" /></button>
        </form>
      </dialog>
    </header>
  );
}
