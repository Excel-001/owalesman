import type { Metadata } from "next";
import { PageHero } from "@/components/blocks";
import { BookingForm } from "@/components/BookingForm";
import { directions, getSettings, list, whatsappLink } from "@/lib/settings";
import { today } from "@/lib/store";

export const metadata: Metadata = { title: "Book a fitting", description: "Plan a bespoke piece, get measured or fit an order, in person or by video." };

export default async function Booking() {
  const s = await getSettings();
  const open = new Set(list(s.booking_days));
  const start = new Date(`${today()}T12:00:00Z`);
  const dates = Array.from({ length: 35 }, (_, i) => new Date(start.getTime() + (i + 1) * 86_400_000))
    .filter((d) => open.has(String(d.getUTCDay() || 7))).slice(0, 18).map((d) => d.toISOString().slice(0, 10));
  const chat = whatsappLink(s, "Hello, I would like to ask about a bespoke piece.");
  return (
    <>
      <PageHero title="Made for you, from the first measurement" crumb="Bespoke" text="Book a session to plan a piece, get measured or fit an order." />
      <div className="wrap two-col" style={{ paddingTop: 14 }}>
        <BookingForm dates={dates} inPerson={Boolean(s.address)} />
        <aside className="summary">
          <h2>What to expect</h2>
          <ol className="steps">
            <li>Choose a session, a day and a time.</li>
            <li>We contact you to confirm, and send the video link if you need one.</li>
            <li>Wear something close-fitting. For a video call, have a tape measure and someone to help.</li>
          </ol>
          {s.address && <p className="muted" style={{ whiteSpace: "pre-line" }}>{s.address}{s.hours && `\n${s.hours}`}</p>}
          {s.address && <p><a className="under" href={directions(s)} target="_blank" rel="noopener noreferrer">Get directions</a></p>}
          {chat && <a className="btn outline" href={chat} target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a>}
        </aside>
      </div>
    </>
  );
}
