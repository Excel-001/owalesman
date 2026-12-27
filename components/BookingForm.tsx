"use client";

import { useState, useTransition } from "react";
import { book, freeTimes } from "@/lib/actions";
import { ActionForm, Field, FieldError, Submit } from "./form";

const TYPES = ["Style consultation", "Measurement session", "Order fitting"];

export function BookingForm({ dates, inPerson }: { dates: string[]; inPerson: boolean }) {
  const [date, setDate] = useState("");
  const [times, setTimes] = useState<string[]>([]);
  const [loading, load] = useTransition();
  const show = (d: string) => new Date(`${d}T12:00:00Z`);
  const part = (d: string, o: Intl.DateTimeFormatOptions) => show(d).toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });

  return (
    <ActionForm action={book} replaceOnOk label="Book a session" className="stack">
      <section className="panel">
        <h2>Session</h2>
        <Field name="type" label="What would you like to book?" as="select" defaultValue={TYPES[0]}>{TYPES.map((t) => <option key={t}>{t}</option>)}</Field>
        <fieldset className="choices across"><legend>How should we meet?</legend>
          {inPerson && <label><input type="radio" name="mode" value="In person" defaultChecked /><span><strong>In person</strong>At our showroom</span></label>}
          <label><input type="radio" name="mode" value="Video call" defaultChecked={!inPerson} /><span><strong>Video call</strong>From wherever you are</span></label>
        </fieldset>
      </section>
      <section className="panel">
        <h2>Date and time</h2>
        {dates.length ? (
          <fieldset className="dates"><legend className="sr">Choose a date</legend>
            {dates.map((d) => (
              <label key={d}>
                <input type="radio" name="date" value={d} checked={date === d} onChange={() => { setDate(d); setTimes([]); load(async () => setTimes(await freeTimes(d))); }} />
                <span><small>{part(d, { weekday: "short" })}</small><strong>{part(d, { day: "numeric" })}</strong><small>{part(d, { month: "short" })}</small></span>
              </label>
            ))}
          </fieldset>
        ) : <p>No dates are open right now. Please contact us.</p>}
        <FieldError name="date" />
        {date && (
          <fieldset className="amounts" aria-busy={loading}><legend>Start time (Nigeria time)</legend>
            {loading ? <p className="muted">Checking times…</p> : times.length ? times.map((t) => <label key={t}><input type="radio" name="time" value={t} /><span>{t}</span></label>) : <p className="muted">This day is fully booked. Please choose another.</p>}
          </fieldset>
        )}
        <FieldError name="time" />
      </section>
      <section className="panel">
        <h2>Your details</h2>
        <Field name="name" label="Full name" autoComplete="name" />
        <div className="pair"><Field name="email" label="Email" type="email" autoComplete="email" /><Field name="phone" label="Phone or WhatsApp" type="tel" autoComplete="tel" /></div>
        <Field name="note" label="Anything we should know?" as="textarea" rows={3} optional maxLength={1000} />
      </section>
      <Submit busy="Booking…">Request this session</Submit>
    </ActionForm>
  );
}
