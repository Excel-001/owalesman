import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Extras } from "@/components/checkout";
import { Icon } from "@/components/icons";
import { getSettings, hasBank, whatsappLink } from "@/lib/settings";
import { METHODS, STATUSES, day, itemText, naira, type OrderStatus } from "@/lib/shared";
import { orderBy } from "@/lib/store";

export const metadata: Metadata = { title: "Your order", robots: { index: false }, referrer: "no-referrer" };
const STEPS: OrderStatus[] = ["pending", "paid", "sewing", "shipped", "delivered"];

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const o = await orderBy("token", (await params).token);
  if (!o) notFound();
  const s = await getSettings();
  const cancelled = o.status === "cancelled";
  const owed = !o.paid_at && !cancelled && (o.total > 0 || o.delivery === null);
  const at = STEPS.indexOf(o.status);
  const chat = whatsappLink(s, `Hello, this is about my order ${o.ref}.`);
  const send = whatsappLink(s, [`Hello, I have placed order *${o.ref}*.`, ...o.items.map(itemText), `Total: ${naira(o.total)}${o.delivery === null ? " plus delivery" : ""}`, o.address && `Deliver to: ${o.name}, ${o.address}, ${o.city}, ${o.state}, ${o.country}`].filter(Boolean).join("\n\n"));
  const first = o.name.split(" ")[0];

  return (
    <div className="wrap">
      <h1 className="plain-title">{cancelled ? "This order was cancelled" : o.paid_at ? `Thank you, ${first}. Your payment is in.` : `Thank you, ${first}. We have your order.`}</h1>
      {!cancelled && <ol className="progress">{STEPS.map((k, i) => <li key={k} data-done={i === 0 || (k === "paid" ? Boolean(o.paid_at) : i <= at)}>{i === 0 ? "Order received" : STATUSES[k]}</li>)}</ol>}
      <div className="two-col">
        <div className="stack">
          {owed && (
            <section className="panel">
              <h2>Payment</h2>
              {o.method === "bank" && hasBank(s) ? (
                  <>
                    <p>Transfer <strong>{naira(o.total)}</strong> and use <strong>{o.ref}</strong> as the description.</p>
                    <dl className="specs"><dt>Bank</dt><dd>{s.bank_name}</dd><dt>Account name</dt><dd>{s.bank_account_name}</dd><dt>Account number</dt><dd><strong>{s.bank_account_number}</strong></dd></dl>
                  </>
                ) : <p>We will contact you on {o.phone} to confirm {o.delivery === null ? "the delivery cost" : "your order"} and arrange payment.</p>}
              {send && <><p>Send us the order on WhatsApp so we can start on it.</p><a className="btn" href={send} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" size={19} /> Send order on WhatsApp</a></>}
            </section>
          )}
          <section className="panel">
            <h2>Order {o.ref}</h2>
            <ul className="lines flat">
              {o.items.map((item, i) => (
                <li key={i}><div><h2>{item.name} × {item.qty}</h2><Extras line={item} /></div><strong>{naira(item.price * item.qty)}</strong></li>
              ))}
            </ul>
          </section>
          <p className="muted">Keep this page’s link, or use your order number and email on the <Link className="under" href="/track">Track order</Link> page.</p>
        </div>
        <aside className="summary">
          <h2>Summary</h2>
          <dl>
            <dt>Date</dt><dd>{day(o.created_at)}</dd>
            <dt>Payment</dt><dd>{METHODS[o.method]}</dd>
            <dt>Subtotal</dt><dd>{naira(o.subtotal)}</dd>
            <dt>Delivery</dt><dd>{o.delivery === null ? "To be confirmed" : o.delivery ? naira(o.delivery) : "Free"}</dd>
            <dt className="total">Total</dt><dd className="total">{naira(o.total)}</dd>
          </dl>
          {o.address && <p className="muted">{o.name}<br />{o.address}<br />{o.city}, {o.state}<br />{o.country}</p>}
          {chat && !owed && <a className="btn outline" href={chat} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>}
        </aside>
      </div>
    </div>
  );
}
