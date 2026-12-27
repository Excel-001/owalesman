"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { placeOrder } from "@/lib/actions";
import { naira, type CartLine, type Method } from "@/lib/shared";
import { removeLine, setQty, useBag } from "./bag";
import { ActionForm, Field, FieldError, Submit, useFormState } from "./form";

export type PayOption = { id: Method; label: string; text: string };

export function Extras({ line }: { line: Pick<CartLine, "size" | "measurements" | "note"> }) {
  const m = Object.entries(line.measurements);
  return (
    <div className="muted extras">
      {line.size && <span>Size: {line.size}</span>}
      {m.length > 0 && <span>{m.map(([k, v]) => `${k} ${v}″`).join(", ")}</span>}
      {line.note && <span>Note: {line.note}</span>}
    </div>
  );
}

// The bag is only known in the browser, so wait for it before saying it is empty.
function useReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready;
}

const Empty = () => <div className="empty"><p>Your bag is empty.</p><Link href="/shop" className="btn">Go to the shop</Link></div>;

export function CartView() {
  const lines = useBag();
  if (!useReady()) return <p className="muted">Loading your bag…</p>;
  if (!lines.length) return <Empty />;
  return (
    <div className="two-col">
      <ul className="lines">
        {lines.map((l, i) => (
          <li key={JSON.stringify([l.id, l.size, l.measurements, l.note])}>
            <Link href={`/shop/${l.slug}`} className="shot"><Image src={l.image} alt={l.name} fill sizes="120px" /></Link>
            <div>
              <h2><Link href={`/shop/${l.slug}`}>{l.name}</Link></h2>
              <Extras line={l} />
              <div className="qty">
                <button aria-label={`One less ${l.name}`} disabled={l.qty < 2} onClick={() => setQty(i, l.qty - 1)}>−</button>
                <output>{l.qty}</output>
                <button aria-label={`One more ${l.name}`} onClick={() => setQty(i, l.qty + 1)}>+</button>
              </div>
            </div>
            <div className="end"><strong>{naira(l.price * l.qty)}</strong><button className="under" onClick={() => removeLine(i)}>Remove</button></div>
          </li>
        ))}
      </ul>
      <aside className="summary">
        <h2>Summary</h2>
        <dl><dt>Subtotal</dt><dd>{naira(lines.reduce((n, l) => n + l.price * l.qty, 0))}</dd></dl>
        <p className="muted">Delivery is added at checkout.</p>
        <Link href="/checkout" className="btn wide">Checkout</Link>
        <Link href="/shop" className="under">Continue shopping</Link>
      </aside>
    </div>
  );
}

export function PayChoices({ options }: { options: PayOption[] }) {
  if (options.length === 1) return <section className="panel"><h2>Payment</h2><p>{options[0].text}.</p><input type="hidden" name="method" value={options[0].id} /></section>;
  return (
    <section className="panel">
      <h2>Payment</h2>
      <fieldset className="choices">
        <legend className="sr">How would you like to pay?</legend>
        {options.map((o, i) => (
          <label key={o.id}><input type="radio" name="method" value={o.id} defaultChecked={i === 0} /><span><strong>{o.label}</strong>{o.text}</span></label>
        ))}
        <FieldError name="method" />
      </fieldset>
    </section>
  );
}

const STATES = "Abia,Adamawa,Akwa Ibom,Anambra,Bauchi,Bayelsa,Benue,Borno,Cross River,Delta,Ebonyi,Edo,Ekiti,Enugu,FCT Abuja,Gombe,Imo,Jigawa,Kaduna,Kano,Katsina,Kebbi,Kogi,Kwara,Lagos,Nasarawa,Niger,Ogun,Ondo,Osun,Oyo,Plateau,Rivers,Sokoto,Taraba,Yobe,Zamfara".split(",");

export function CheckoutForm({ options, feeNg, feeIntl }: { options: PayOption[]; feeNg: number | null; feeIntl: number | null }) {
  const lines = useBag();
  const [country, setCountry] = useState("Nigeria");
  const [abroad, setAbroad] = useState(false);
  if (!useReady()) return <p className="muted">Loading your bag…</p>;

  const subtotal = lines.reduce((n, l) => n + l.price * l.qty, 0);
  const fee = abroad ? feeIntl : feeNg;
  const due = subtotal + (fee ?? 0);
  const cart = JSON.stringify(lines.map(({ id, qty, size, measurements, note }) => ({ id, qty, size, measurements, note })));

  return (
    <ActionForm action={placeOrder} label="Checkout">
      <CheckoutBody empty={!lines.length}>
        <div className="two-col">
          <div className="stack">
            <section className="panel">
              <h2>Your details</h2>
              <Field name="name" label="Full name" autoComplete="name" />
              <div className="pair">
                <Field name="email" label="Email" type="email" autoComplete="email" />
                <Field name="phone" label="Phone or WhatsApp" type="tel" autoComplete="tel" />
              </div>
            </section>
            <section className="panel">
              <h2>Delivery</h2>
              <div className="choices across">
                <label><input type="radio" name="where" checked={!abroad} onChange={() => { setAbroad(false); setCountry("Nigeria"); }} /><span><strong>Nigeria</strong></span></label>
                <label><input type="radio" name="where" checked={abroad} onChange={() => { setAbroad(true); setCountry(""); }} /><span><strong>Another country</strong></span></label>
              </div>
              {abroad ? <Field name="country" label="Country" autoComplete="country-name" value={country} onChange={(e) => setCountry(e.target.value)} /> : <input type="hidden" name="country" value="Nigeria" />}
              <Field name="address" label="Address" autoComplete="street-address" />
              <div className="pair">
                <Field name="city" label="City or town" autoComplete="address-level2" />
                {abroad ? <Field key="region" name="state" label="State or region" autoComplete="address-level1" /> : (
                  <Field key="state" name="state" label="State" as="select" defaultValue="" autoComplete="address-level1"><option value="" disabled>Choose a state</option>{STATES.map((s) => <option key={s}>{s}</option>)}</Field>
                )}
              </div>
              <Field name="note" label="Order note" as="textarea" rows={3} optional maxLength={1000} />
            </section>
            <PayChoices options={options} />
          </div>
          <aside className="summary">
            <h2>Your order</h2>
            <ul className="mini">
              {lines.map((l, i) => (
                <li key={i}><Image src={l.image} alt="" width={56} height={70} /><div>{l.name} × {l.qty}<Extras line={l} /></div><span>{naira(l.price * l.qty)}</span></li>
              ))}
            </ul>
            <dl>
              <dt>Subtotal</dt><dd>{naira(subtotal)}</dd>
              <dt>Delivery</dt><dd>{fee === null ? "We will confirm" : fee === 0 ? "Free" : naira(fee)}</dd>
              <dt className="total">Total</dt><dd className="total">{naira(due)}</dd>
            </dl>
            {fee === null && <p className="muted">Delivery is not included yet. We will contact you with the cost.</p>}
            <input type="hidden" name="cart" value={cart} />
            <Submit className="btn wide" busy="Placing order…">Place order</Submit>
            <p className="muted">By ordering you agree to our <Link href="/terms" className="under">terms</Link>.</p>
          </aside>
        </div>
      </CheckoutBody>
    </ActionForm>
  );
}

// After a successful order the bag empties just before the page changes. Keep the form up until it does.
function CheckoutBody({ empty, children }: { empty: boolean; children: React.ReactNode }) {
  const { state } = useFormState();
  if (empty) return state?.redirect ? <p className="muted">Order received. Taking you to it…</p> : <Empty />;
  return children;
}

