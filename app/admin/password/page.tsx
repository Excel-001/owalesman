import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Field, Submit } from "@/components/form";
import { Logo, brandOf } from "@/components/logo";
import { setPassword } from "@/lib/admin-actions";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import "../admin.css";

export const metadata: Metadata = { title: "New password", robots: { index: false } };

export default async function NewPassword() {
  await requireAdmin();
  return (
    <main className="login">
      <Logo {...brandOf(await getSettings())} />
      <h1>Choose a new password</h1>
      <ActionForm action={setPassword} className="stack">
        <Field name="password" label="New password" type="password" autoComplete="new-password" help="At least 10 characters." autoFocus />
        <Field name="again" label="Type it again" type="password" autoComplete="new-password" />
        <Submit className="btn wide" busy="Saving…">Save password</Submit>
      </ActionForm>
      <Link href="/admin" className="tiny">Go to the admin</Link>
    </main>
  );
}
