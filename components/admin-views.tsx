import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import * as act from "@/lib/admin-actions";
import { all, one } from "@/lib/db";
import { GROUPS, getSettings } from "@/lib/settings";
import { METHODS, STATUSES, day, naira, type Order, type OrderStatus } from "@/lib/shared";
import { categories, collections, orderBy, orders, productById, products, type Named, today } from "@/lib/store";
import { Check, Do, ImageField } from "./admin";
import { ProductMedia } from "./ProductMedia";
import { Extras } from "./checkout";
import { ActionForm, Field, Submit } from "./form";

const Head = ({ title, children }: { title: string; children?: React.ReactNode }) => <div className="head"><h1>{title}</h1>{children}</div>;
const tone = (s: string) => (["paid", "delivered", "active", "confirmed"].includes(s) ? "good" : ["pending", "new"].includes(s) ? "warn" : ["cancelled", "void"].includes(s) ? "off" : "");
const Pill = ({ s, children }: { s: string; children: React.ReactNode }) => <span className={`pill ${tone(s)}`}>{children}</span>;
const None = ({ children }: { children: React.ReactNode }) => <p className="muted">{children}</p>;

/* Dashboard */

export async function Dashboard() {
  const s = await getSettings();
  const n = (await one<Record<string, number>>(`SELECT
    (SELECT COUNT(*)::int FROM orders WHERE status = 'pending') AS waiting,
    (SELECT COUNT(*)::int FROM orders WHERE status IN ('paid','sewing')) AS making,
    (SELECT COALESCE(SUM(total), 0)::int FROM orders WHERE paid_at >= ? AND status != 'cancelled') AS month,
    (SELECT COUNT(*)::int FROM bookings WHERE status IN ('new','confirmed') AND date >= ?) AS booked,
    (SELECT COUNT(*)::int FROM messages WHERE read = 0) AS unread`, [new Date(Date.now() - 30 * 86_400_000).toISOString(), today()]))!;
  const recent = (await orders()).slice(0, 8);
  const todo = [
    !s.prices_confirmed && ["Replace the placeholder product names and prices, then tick them as confirmed", "/admin/products"],
    !s.whatsapp && ["Add your WhatsApp number, so customers can order", "/admin/settings/contact"],
    !s.email && ["Add your email address", "/admin/settings/contact"],
    !s.address && ["Add your showroom address, to open in-person bookings", "/admin/settings/contact"],
    !s.delivery_ng && ["Set a delivery fee, or keep confirming it with each customer", "/admin/settings/payment"],
  ].filter((t): t is string[] => Boolean(t));

  return (
    <>
      <Head title="Dashboard"><Link className="btn" href="/admin/products/new">Add product</Link></Head>
      <div className="figures">
        <Link href="/admin/orders?status=pending"><strong>{n.waiting}</strong>Awaiting payment</Link>
        <Link href="/admin/orders"><strong>{n.making}</strong>To make</Link>
        <Link href="/admin/orders"><strong>{naira(n.month)}</strong>Paid, last 30 days</Link>
        <Link href="/admin/bookings"><strong>{n.booked}</strong>Upcoming bookings</Link>
        <Link href="/admin/messages"><strong>{n.unread}</strong>Unread messages</Link>
      </div>
      <div className="boxes">
        {todo.length > 0 && <section className="box"><h2>Before you open</h2><ul className="todo">{todo.map(([t, href]) => <li key={t}><span>{t}</span><Link className="under" href={href}>Open</Link></li>)}</ul></section>}
        <section className="box"><h2>Latest orders</h2>{recent.length ? <OrderTable items={recent} /> : <None>Orders will appear here.</None>}</section>
      </div>
    </>
  );
}

/* Products */

export async function Products({ saved }: { saved: boolean }) {
  const items = await products({ drafts: true });
  const label = { active: "On sale", sold_out: "Sold out", draft: "Draft" };
  return (
    <>
      <Head title="Products"><Link className="btn" href="/admin/products/new">Add product</Link></Head>
      {saved && <p className="notice ok" role="status" style={{ marginBottom: 20 }}>Product added.</p>}
      <div className="table"><table>
        <thead><tr><th>Photo</th><th>Name</th><th><span className="sr">Edit</span></th><th>Category</th><th>Price</th><th>Shown as</th><th>Status</th></tr></thead>
        <tbody>{items.map((p) => (
          <tr key={p.id}>
            <td>{p.images[0] && <Image src={p.images[0]} alt="" width={48} height={60} />}</td>
            <td><Link href={`/admin/products/${p.id}`}>{p.name}</Link></td>
            <td><Link className="btn outline edit" href={`/admin/products/${p.id}`} aria-label={`Edit ${p.name}`}>Edit</Link></td>
            <td>{p.category ?? "None"}</td><td>{naira(p.price)}</td>
            <td>{[p.new_arrival && "New arrival", p.best_seller && "Best seller"].filter(Boolean).join(", ")}</td>
            <td><Pill s={p.status === "active" ? "active" : p.status === "sold_out" ? "void" : ""}>{label[p.status]}</Pill></td>
          </tr>
        ))}</tbody>
      </table></div>
    </>
  );
}

export async function ProductEdit({ id }: { id: number }) {
  const p = id ? await productById(id) : undefined;
  if ((id || Number.isNaN(id)) && !p) notFound();
  const [cats, cols] = await Promise.all([categories(), collections()]);
  const options = (items: Named[]) => <><option value="">None</option>{items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</>;
  return (
    <>
      <Head title={p ? p.name : "Add product"}>{p && <div className="actions">{p.status !== "draft" && <a className="tiny" href={`/shop/${p.slug}`} target="_blank">View on site</a>}<Do className="tiny bad" confirm={`Delete ${p.name}? This cannot be undone.`} action={act.deleteProduct.bind(null, p.id)}>Delete</Do></div>}</Head>
      <ActionForm action={act.saveProduct}>
        <input type="hidden" name="id" value={p?.id ?? 0} />
        <div className="cols2">
          <div className="boxes">
            <ProductMedia images={p?.images ?? []} video={p?.video ?? ""} />
            <section className="box">
              <Field name="name" label="Name" defaultValue={p?.name} />
              <Field name="price" label="Price in naira" inputMode="numeric" defaultValue={p?.price} />
              <Field name="short" label="Short description" as="textarea" rows={2} defaultValue={p?.short} />
              <Field name="description" label="Full description" as="textarea" rows={5} defaultValue={p?.description} />
              <Field name="care" label="Care instructions" as="textarea" rows={4} defaultValue={p?.care} />
            </section>
            <section className="box"><Field name="instagram" label="Instagram post link" optional type="url" inputMode="url" placeholder="https://www.instagram.com/…" defaultValue={p?.instagram} help="Adds a link to the post on the product page." /></section>
          </div>
          <div className="boxes">
            <section className="box">
              {p && <Field name="status" label="Status" as="select" defaultValue={p.status}><option value="active">On sale</option><option value="sold_out">Sold out</option><option value="draft">Draft, hidden</option></Field>}
              <Check name="new_arrival" label="New arrival" defaultChecked={Boolean(p?.new_arrival)} />
              <Check name="best_seller" label="Best seller" defaultChecked={Boolean(p?.best_seller)} />
            </section>
            <section className="box">
              <Field name="category_id" label="Category" as="select" defaultValue={p?.category_id ?? ""}>{options(cats)}</Field>
              <Field name="collection_id" label="Collection" as="select" defaultValue={p?.collection_id ?? ""}>{options(cols)}</Field>
              <Field name="sizes" label="Sizes" defaultValue={(p?.sizes ?? ["S", "M", "L", "XL", "2XL", "3XL"]).join(", ")} help="Separate with commas. Leave empty for one size." />
              <Field name="sort" label="Position" type="number" defaultValue={p?.sort ?? 0} help="Lower numbers come first." />
              <Field name="slug" label="Web address" defaultValue={p?.slug} help="Made from the name if left empty." />
            </section>
            {p ? <Submit className="btn wide" busy="Saving…">Save product</Submit> : (
              <>
                <Submit className="btn wide outline" busy="Saving…" name="status" value="draft">Save as draft</Submit>
                <Submit className="btn wide" busy="Saving…" name="status" value="active">Put on sale</Submit>
              </>
            )}
          </div>
        </div>
      </ActionForm>
    </>
  );
}

export async function Groups() {
  const sets = [["categories", "Categories", await categories()], ["collections", "Collections", await collections()]] as const;
  return (
    <>
      <Head title="Categories and collections" />
      <div className="boxes">{sets.map(([kind, title, items]) => (
        <section className="box" key={kind}>
          <h2>{title}</h2>
          {items.map((c) => (
            <div className="inline-form" key={c.id}>
              <ActionForm action={act.saveNamed.bind(null, kind)} className="inline-form" label={c.name}>
                <input type="hidden" name="id" value={c.id} />
                <Field name="name" label="Name" defaultValue={c.name} />
                <Field name="sort" label="Position" type="number" className="short" defaultValue={c.sort} />
                {kind === "collections" && <Check name="show_home" label="On homepage" defaultChecked={Boolean(c.show_home)} />}
                <Submit className="btn outline" busy="Saving…">Save</Submit>
              </ActionForm>
              <Do className="tiny bad" confirm={`Delete ${c.name}? Its products stay in the shop.`} action={act.deleteNamed.bind(null, kind, c.id)}>Delete</Do>
            </div>
          ))}
          <ActionForm action={act.saveNamed.bind(null, kind)} className="inline-form" resetOnOk label={`Add to ${title}`}>
            <Field name="name" label={`New ${kind === "categories" ? "category" : "collection"}`} />
            <Field name="sort" label="Position" type="number" className="short" defaultValue={items.length + 1} />
            <Submit className="btn" busy="Adding…">Add</Submit>
          </ActionForm>
        </section>
      ))}</div>
    </>
  );
}

/* Orders */

function OrderTable({ items }: { items: Order[] }) {
  return (
    <div className="table"><table>
      <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Payment</th><th>Total</th><th>Status</th></tr></thead>
      <tbody>{items.map((o) => (
        <tr key={o.id}>
          <td><Link href={`/admin/orders/${o.id}`}>{o.ref}</Link></td><td>{day(o.created_at)}</td><td>{o.name}</td>
          <td>{METHODS[o.method]}</td><td>{naira(o.total)}</td><td><Pill s={o.status}>{STATUSES[o.status]}</Pill></td>
        </tr>
      ))}</tbody>
    </table></div>
  );
}

export async function Orders({ status }: { status?: string }) {
  const now = status && Object.hasOwn(STATUSES, status) ? status : undefined;
  const items = await orders(now);
  return (
    <>
      <Head title="Orders" />
      <nav className="tabs" aria-label="Order status">
        <Link href="/admin/orders" aria-current={now ? undefined : "page"}>All</Link>
        {Object.entries(STATUSES).map(([k, label]) => <Link key={k} href={`/admin/orders?status=${k}`} aria-current={now === k ? "page" : undefined}>{label}</Link>)}
      </nav>
      {items.length ? <OrderTable items={items} /> : <None>No orders here yet.</None>}
    </>
  );
}

export async function OrderEdit({ id }: { id: number }) {
  const o = Number.isInteger(id) ? await orderBy("id", id) : undefined;
  if (!o) notFound();
  const closed = o.status === "cancelled";
  const choices: OrderStatus[] = ["pending", "paid", "sewing", "shipped", "delivered", "cancelled"];
  const phone = o.phone.replace(/\D/g, "").replace(/^0/, "234");
  return (
    <>
      <Head title={`Order ${o.ref}`}><div className="actions"><Pill s={o.status}>{STATUSES[o.status]}</Pill><a className="tiny" href={`/order/${o.token}`} target="_blank">Customer’s view</a></div></Head>
      <div className="cols2">
        <div className="boxes">
          <section className="box">
            <h2>Items</h2>
            <ul className="lines flat">{o.items.map((i, n) => <li key={n}><div><h2>{i.name} × {i.qty}</h2><Extras line={i} /></div><strong>{naira(i.price * i.qty)}</strong></li>)}</ul>
            <dl className="specs">
              <dt>Subtotal</dt><dd>{naira(o.subtotal)}</dd>
              <dt>Delivery</dt><dd>{o.delivery === null ? "Not set" : naira(o.delivery)}</dd>
              <dt>Total</dt><dd><strong>{naira(o.total)}</strong></dd>
            </dl>
            {o.note && <p><strong>Customer note:</strong> {o.note}</p>}
          </section>
          <section className="box">
            <h2>Customer</h2>
            <dl className="specs">
              <dt>Name</dt><dd>{o.name}</dd>
              <dt>Email</dt><dd><a className="under" href={`mailto:${o.email}`}>{o.email}</a></dd>
              <dt>Phone</dt><dd>{o.phone} <a className="under" href={`https://wa.me/${phone}`} target="_blank" rel="noopener noreferrer">WhatsApp</a></dd>
              {o.address && <><dt>Address</dt><dd>{o.address}, {o.city}, {o.state}, {o.country}</dd></>}
            </dl>
          </section>
        </div>
        <div className="boxes">
          <section className="box">
            <h2>Payment</h2>
            <p>{METHODS[o.method]}<br /><span className="muted">{o.paid_at ? `Paid ${day(o.paid_at)}` : "Not paid yet"}</span></p>
            {!o.paid_at && !closed && <Do className="btn" confirm={`Mark ${o.ref} as paid? Only do this once ${naira(o.total)} has reached you.`} action={act.markOrderPaid.bind(null, o.id)}>Mark as paid</Do>}
          </section>
          <ActionForm action={act.updateOrder} className="box" key={`${o.status}${o.paid_at}`}>
            <h2>Progress</h2>
            <input type="hidden" name="id" value={o.id} />
            {!closed && <Field name="status" label="Status" as="select" defaultValue={o.status} help="Cancelling cannot be undone.">{choices.map((k) => <option key={k} value={k}>{STATUSES[k]}</option>)}</Field>}
            {!o.paid_at && !closed && <Field name="delivery" label="Delivery fee in naira" inputMode="numeric" defaultValue={o.delivery ?? ""} help="Added to the total the customer sees." />}
            <Field name="admin_note" label="Private note" as="textarea" rows={4} defaultValue={o.admin_note} />
            <Submit className="btn outline" busy="Saving…">Save</Submit>
          </ActionForm>
        </div>
      </div>
    </>
  );
}

/* Bookings, messages, subscribers */

type Booking = { id: number; ref: string; type: string; mode: string; name: string; email: string; phone: string; date: string; time: string; note: string; status: string };
export async function Bookings() {
  const items = await all<Booking>("SELECT * FROM bookings ORDER BY date DESC, time DESC LIMIT 300");
  const next: Record<string, [string, string][]> = { new: [["confirmed", "Confirm"], ["cancelled", "Cancel"]], confirmed: [["done", "Mark done"], ["cancelled", "Cancel"]], done: [], cancelled: [["new", "Reopen"]] };
  const label: Record<string, string> = { new: "To confirm", confirmed: "Confirmed", done: "Done", cancelled: "Cancelled" };
  return (
    <>
      <Head title="Bookings"><Link className="tiny" href="/admin/settings/booking">Change open days and times</Link></Head>
      {items.length ? <div className="table"><table>
        <thead><tr><th>When</th><th>Session</th><th>Customer</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead>
        <tbody>{items.map((b) => (
          <tr key={b.id}>
            <td>{day(b.date)}<br />{b.time}</td><td>{b.type}<br /><span className="muted">{b.mode}</span></td>
            <td>{b.name}<br /><span className="muted">{b.phone}, {b.email}</span>{b.note && <><br />“{b.note}”</>}</td>
            <td><Pill s={b.status}>{label[b.status]}</Pill></td>
            <td><div className="actions">{next[b.status].map(([to, text]) => <Do key={to} className={`tiny ${to === "cancelled" ? "bad" : ""}`} confirm={to === "cancelled" ? `Cancel the booking for ${b.name}?` : undefined} action={act.setBooking.bind(null, b.id, to)}>{text}</Do>)}</div></td>
          </tr>
        ))}</tbody>
      </table></div> : <None>Bookings from the site will appear here.</None>}
    </>
  );
}

export async function Messages() {
  const items = await all<{ id: number; name: string; email: string; subject: string; body: string; read: number; created_at: string }>("SELECT * FROM messages ORDER BY read, id DESC LIMIT 300");
  return (
    <>
      <Head title="Messages" />
      <div className="boxes">
        {items.length ? items.map((m) => (
          <article className="box" key={m.id}>
            <div className="actions"><h2>{m.subject}</h2>{!m.read && <Pill s="new">New</Pill>}</div>
            <p className="muted">{m.name}, {m.email}, {day(m.created_at)}</p>
            <pre>{m.body}</pre>
            <div className="actions">
              <a className="btn outline" href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}>Reply by email</a>
              <Do action={act.setMessageRead.bind(null, m.id, !m.read)}>{m.read ? "Mark as unread" : "Mark as read"}</Do>
              <Do className="tiny bad" confirm="Delete this message? This cannot be undone." action={act.deleteMessage.bind(null, m.id)}>Delete</Do>
            </div>
          </article>
        )) : <None>Messages from the contact page will appear here.</None>}
      </div>
    </>
  );
}

export async function Subscribers() {
  const items = await all<{ email: string; created_at: string }>("SELECT * FROM subscribers ORDER BY created_at DESC");
  return (
    <>
      <Head title="Subscribers" />
      {items.length ? (
        <div className="boxes">
          <section className="box"><div className="field"><label htmlFor="emails">All addresses, ready to copy</label><textarea id="emails" rows={4} readOnly value={items.map((i) => i.email).join(", ")} /></div></section>
          <div className="table"><table><thead><tr><th>Email</th><th>Joined</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>{items.map((i) => <tr key={i.email}><td>{i.email}</td><td>{day(i.created_at)}</td><td><Do className="tiny bad" confirm={`Remove ${i.email}?`} action={act.removeSubscriber.bind(null, i.email)}>Remove</Do></td></tr>)}</tbody>
          </table></div>
        </div>
      ) : <None>People who join your newsletter will appear here.</None>}
    </>
  );
}

/* Homepage slides and FAQs */

type SlideRow = { id: number; eyebrow: string; title: string; sub: string; href: string; image: string; sort: number; active: number };
export async function Slides() {
  const items = await all<SlideRow>("SELECT * FROM slides ORDER BY sort, id");
  const blank: SlideRow = { id: 0, eyebrow: "", title: "", sub: "", href: "/shop", image: "", sort: items.length, active: 1 };
  const form = (s: SlideRow) => (
    <ActionForm key={s.id} action={act.saveSlide} className="box" resetOnOk={!s.id} label={s.title || "New slide"}>
      <h2>{s.id ? s.title : "Add a slide"}</h2>
      <input type="hidden" name="id" value={s.id} />
      <ImageField key={`${s.id}-${items.length}`} name="image" label="Photo" value={s.image ? [s.image] : []} help="A cut-out with a transparent background looks best. A normal photo fills the space." />
      <div className="pair"><Field name="title" label="Title" defaultValue={s.title} /><Field name="eyebrow" label="Small label above" defaultValue={s.eyebrow} optional /></div>
      <div className="pair"><Field name="sub" label="Line below" defaultValue={s.sub} optional /><Field name="href" label="Links to" defaultValue={s.href} /></div>
      <div className="actions">
        <Field name="sort" label="Position" type="number" defaultValue={s.sort} />
        <Check name="active" label="Show on homepage" defaultChecked={Boolean(s.active)} />
      </div>
      <div className="actions"><Submit className={s.id ? "btn outline" : "btn"} busy="Saving…">{s.id ? "Save slide" : "Add slide"}</Submit>{s.id > 0 && <Do className="tiny bad" confirm={`Delete the slide “${s.title}”?`} action={act.deleteSlide.bind(null, s.id)}>Delete</Do>}</div>
    </ActionForm>
  );
  return <><Head title="Homepage slides" /><div className="boxes">{items.map(form)}{form(blank)}</div></>;
}

export async function FaqList() {
  const items = await all<{ id: number; question: string; answer: string; sort: number }>("SELECT * FROM faqs ORDER BY sort, id");
  const form = (f: { id: number; question: string; answer: string; sort: number }) => (
    <ActionForm key={f.id} action={act.saveFaq} className="box" resetOnOk={!f.id} label={f.question || "New question"}>
      {!f.id && <h2>Add a question</h2>}
      <input type="hidden" name="id" value={f.id} />
      <Field name="question" label="Question" defaultValue={f.question} />
      <Field name="answer" label="Answer" as="textarea" rows={3} defaultValue={f.answer} />
      <div className="actions"><Field name="sort" label="Position" type="number" defaultValue={f.sort} /></div>
      <div className="actions"><Submit className={f.id ? "btn outline" : "btn"} busy="Saving…">{f.id ? "Save" : "Add question"}</Submit>{f.id > 0 && <Do className="tiny bad" confirm="Delete this question?" action={act.deleteFaq.bind(null, f.id)}>Delete</Do>}</div>
    </ActionForm>
  );
  return <><Head title="FAQs"><p className="muted">The first six appear on the homepage.</p></Head><div className="boxes">{items.map(form)}{form({ id: 0, question: "", answer: "", sort: items.length })}</div></>;
}

/* Settings */

export async function Settings({ group }: { group: string }) {
  const g = GROUPS.find((x) => x.id === group);
  if (!g) notFound();
  const s = await getSettings();
  return (
    <>
      <Head title="Settings" />
      <nav className="tabs" aria-label="Settings">{GROUPS.map((x) => <Link key={x.id} href={`/admin/settings/${x.id}`} aria-current={x.id === group ? "page" : undefined}>{x.title}</Link>)}</nav>
      <ActionForm key={g.id} action={act.saveSettings} className="box" label={g.title}>
        <input type="hidden" name="group" value={g.id} />
        {g.intro && <p className="muted">{g.intro}</p>}
        {g.fields.map((f) => {
          if (f.type === "image") return <ImageField key={f.key} name={f.key} label={f.label} help={f.help} value={s[f.key] ? [s[f.key]] : []} />;
          if (f.type === "images") return <ImageField key={f.key} name={f.key} label={f.label} help={f.help} multiple product value={JSON.parse(s[f.key] || "[]")} />;
          if (f.type === "color") return <Field key={f.key} name={f.key} label={f.label} type="color" defaultValue={s[f.key]} />;
          if (f.type === "check") return <Check key={f.key} name={f.key} label={f.label} help={f.help} defaultChecked={Boolean(s[f.key])} />;
          return <Field key={f.key} name={f.key} label={f.label} help={f.help} defaultValue={s[f.key]} as={f.type === "area" ? "textarea" : "input"} rows={f.type === "area" ? (f.key.startsWith("policy") || f.key === "about_story" ? 12 : 3) : undefined} inputMode={f.type === "number" ? "numeric" : undefined} />;
        })}
        <div><Submit busy="Saving…">Save settings</Submit></div>
      </ActionForm>
    </>
  );
}
