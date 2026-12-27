import Link from "next/link";
import { ActionForm, Submit, Trap } from "@/components/form";
import { Header } from "@/components/Header";
import { Logo, brandOf } from "@/components/logo";
import { subscribe } from "@/lib/actions";
import { ldJson, storeLd } from "@/lib/seo";
import { getSettings, whatsappLink } from "@/lib/settings";
import { categories } from "@/lib/store";

const COMPANY = [["About us", "/about"], ["Contact us", "/contact"], ["Privacy", "/privacy"], ["Terms", "/terms"]];
const HELP = [["FAQs", "/faqs"], ["Track order", "/track"], ["Size guide", "/size-guide"], ["Shipping", "/shipping"], ["Returns", "/returns"]];

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [s, cats] = await Promise.all([getSettings(), categories()]);
  const whatsapp = whatsappLink(s);
  const social = [["Instagram", s.instagram], ["TikTok", s.tiktok], ["Facebook", s.facebook], ["X", s.x], ["WhatsApp", whatsapp]].filter(([, url]) => url) as [string, string][];
  const links = (items: string[][]) => <ul>{items.map(([label, href]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(storeLd(s))} />
      <a href="#main" className="skip">Skip to content</a>
      {s.announcement && <p className="announce">{s.announcement}</p>}
      <Header {...brandOf(s)} />
      <main id="main">{children}</main>

      <section className="newsletter">
        <div className="wrap">
          <div><h2>{s.newsletter_title}</h2><p>{s.newsletter_text}</p></div>
          <ActionForm action={subscribe} resetOnOk label="Newsletter">
            <div>
              <label className="sr" htmlFor="news">Email address</label>
              <input id="news" name="email" type="email" placeholder="Your email address" autoComplete="email" />
              <Trap />
              <Submit className="btn light">Subscribe</Submit>
            </div>
          </ActionForm>
        </div>
      </section>

      <footer>
        <div className="wrap cols">
          <div>
            <Link href="/" className="logo" aria-label={`${s.brand}, home`}><Logo {...brandOf(s)} /></Link>
            <div className="contact-lines">
              <span>{s.tagline}</span>
              {s.address && <span>{s.address}</span>}
              {s.email && <a href={`mailto:${s.email}`}>{s.email}</a>}
              {s.phone && <a href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a>}
              {social.map(([label, url]) => <a key={label} href={url} target="_blank" rel="noopener noreferrer">{label}</a>)}
            </div>
          </div>
          <div><h2>Company</h2>{links(COMPANY)}</div>
          <div><h2>Help</h2>{links(HELP)}</div>
          <div><h2>Shop</h2>{links([["Shop all", "/shop"], ...cats.filter((c) => c.n).map((c) => [c.name, `/shop?category=${c.slug}`]), ["Wishlist", "/wishlist"]])}</div>
        </div>
        <div className="wrap base"><span>© {new Date().getFullYear()} {s.brand}</span></div>
      </footer>
    </>
  );
}
