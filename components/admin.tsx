"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { signOut } from "@/lib/admin-actions";
import { FieldError, useFormState } from "./form";
import { Logo, type Brand } from "./logo";

const NAV = [["Dashboard", ""], ["Orders", "orders"], ["Products", "products"], ["Categories", "groups"], ["Bookings", "bookings"], ["Messages", "messages"], ["Subscribers", "subscribers"], ["Homepage slides", "slides"], ["FAQs", "faqs"], ["Settings", "settings"]];

export function AdminNav({ brand, counts }: { brand: Brand; counts: Record<string, number> }) {
  const section = usePathname().split("/")[2] ?? "";
  return (
    <aside className="side">
      <Logo {...brand} row dark />
      <nav aria-label="Admin">
        {NAV.map(([label, key]) => (
          <Link key={key} href={`/admin${key && `/${key}`}`} aria-current={section === key ? "page" : undefined}>{label}{counts[key] > 0 && <b>{counts[key]}</b>}</Link>
        ))}
      </nav>
      <nav className="foot"><a href="/" target="_blank">View site</a><button onClick={() => signOut()}>Sign out</button></nav>
    </aside>
  );
}

/** Runs a bound server action. With `confirm`, it asks first. */
export function Do({ action, children, confirm: question, className = "tiny" }: { action: () => Promise<unknown>; children: ReactNode; confirm?: string; className?: string }) {
  const [busy, start] = useTransition();
  return (
    <button type="button" className={className} disabled={busy} onClick={() => { if (!question || window.confirm(question)) start(async () => void (await action())); }}>
      {busy ? "Working…" : children}
    </button>
  );
}

export function Check({ name, label, defaultChecked, help }: { name: string; label: string; defaultChecked?: boolean; help?: string }) {
  return <label className="check"><input type="checkbox" name={name} value="1" defaultChecked={defaultChecked} /><span>{label}{help && <small>{help}</small>}</span></label>;
}

/** Uploads straight away and keeps the order in a hidden field. The first photo is the main one. */
export function ImageField({ name, label, help, value = [], state, multiple, product }: { name: string; label: string; help?: string; value?: string[]; state?: [string[], Dispatch<SetStateAction<string[]>>]; multiple?: boolean; product?: boolean }) {
  const own = useState(value);
  const [images, setImages] = state ?? own;
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState("");
  const { pending } = useFormState();

  async function add(files: FileList | null) {
    const chosen = [...(files ?? [])];
    setError("");
    setBusy(chosen.length);
    for (const file of chosen) {
      const body = new FormData();
      body.set("file", file);
      body.set("kind", product ? "product" : "free");
      try {
        const response = await fetch("/api/upload", { method: "POST", body });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        setImages((now) => (multiple ? [...now, result.url] : [result.url]));
      } catch (e) {
        setError(`${file.name}: ${e instanceof Error ? e.message : "upload failed"}`);
      }
      setBusy((n) => n - 1);
    }
  }
  const move = (i: number, by: number) => setImages((now) => { const next = [...now]; [next[i], next[i + by]] = [next[i + by], next[i]]; return next; });

  return (
    <div className="field">
      <label>{label}</label>
      <input type="hidden" name={name} value={JSON.stringify(images)} />
      <div className={`pics ${multiple ? "" : "one"}`}>
        {images.map((src, i) => (
          <figure key={src}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={`Photo ${i + 1}`} />
            <div>
              {multiple && <button type="button" aria-label="Move earlier" disabled={i === 0} onClick={() => move(i, -1)}>←</button>}
              <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setImages(images.filter((_, n) => n !== i))}>Remove</button>
              {multiple && <button type="button" aria-label="Move later" disabled={i === images.length - 1} onClick={() => move(i, 1)}>→</button>}
            </div>
          </figure>
        ))}
        {(multiple || !images.length) && (
          <label className="drop">{busy ? `Uploading ${busy}…` : multiple ? "Add photos" : "Add photo"}
            <input className="sr" type="file" accept="image/*" multiple={multiple} disabled={busy > 0 || pending} onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
          </label>
        )}
      </div>
      {help && <small>{help}</small>}
      {error && <small className="error" role="alert">{error}</small>}
      <FieldError name={name} />
    </div>
  );
}
