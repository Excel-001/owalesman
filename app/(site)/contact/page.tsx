import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/blocks";
import { ActionForm, Field, Submit, Trap } from "@/components/form";
import { sendMessage } from "@/lib/actions";
import { directions, getSettings, whatsappLink } from "@/lib/settings";

export const metadata: Metadata = { title: "Contact us", description: "Ask about a piece, an order or something you would like made." };
export default async function Contact() {
  const s = await getSettings();
  const chat = whatsappLink(s);
  return (
    <>
      <PageHero title="Contact us" text="Ask about a piece, an order or something you would like made." />
      <div className="wrap two-col" style={{ paddingTop: 14 }}>
        <ActionForm action={sendMessage} replaceOnOk className="stack">
          <div className="pair"><Field name="name" label="Your name" autoComplete="name" /><Field name="email" label="Email" type="email" autoComplete="email" /></div>
          <Field name="subject" label="Subject" />
          <Field name="body" label="Message" as="textarea" rows={6} />
          <Trap />
          <Submit busy="Sending…">Send message</Submit>
        </ActionForm>
        <aside className="summary">
          <h2>Other ways to reach us</h2>
          <div className="contact-lines" style={{ margin: 0 }}>
            {s.email && <a href={`mailto:${s.email}`}>{s.email}</a>}
            {s.phone && <a href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a>}
            {s.address && <span>{s.address}</span>}
            {s.address && <a className="under" href={directions(s)} target="_blank" rel="noopener noreferrer">Get directions</a>}
            {s.hours && <span>{s.hours}</span>}
            <Link href="/booking" className="under">Book a session</Link>
          </div>
          {chat && <a className="btn outline" href={chat} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>}
        </aside>
      </div>
    </>
  );
}
