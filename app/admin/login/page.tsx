import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm, Field, Submit } from "@/components/form";
import { Logo, brandOf } from "@/components/logo";
import { sendReset, signIn } from "@/lib/admin-actions";
import { isAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import "../admin.css";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

export default async function Login({ searchParams }: { searchParams: Promise<{ reset?: string; link?: string }> }) {
  if (await isAdmin()) redirect("/admin");
  const { reset, link } = await searchParams;
  return (
    <main className="login">
      <Logo {...brandOf(await getSettings())} />
      {reset ? (
        <>
          <h1>Reset your password</h1>
          <ActionForm action={sendReset} className="stack" replaceOnOk>
            <Field name="email" label="Email" type="email" autoComplete="email" autoFocus />
            <Submit className="btn wide" busy="Sending…">Send me a link</Submit>
          </ActionForm>
          <Link href="/admin/login" className="tiny">Back to sign in</Link>
        </>
      ) : (
        <>
          <h1>Admin</h1>
          {link && <p className="notice bad" role="alert">That link has expired or was already used. Ask for a new one.</p>}
          <ActionForm action={signIn} className="stack">
            <Field name="email" label="Email" type="email" autoComplete="username" autoFocus />
            <Field name="password" label="Password" type="password" autoComplete="current-password" />
            <Submit className="btn wide" busy="Signing in…">Sign in</Submit>
          </ActionForm>
          <Link href="/admin/login?reset=1" className="tiny">Forgot your password?</Link>
        </>
      )}
    </main>
  );
}
