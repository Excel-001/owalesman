import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm, Field, Submit } from "@/components/form";
import { signIn } from "@/lib/admin-actions";
import { Logo, brandOf } from "@/components/logo";
import { isAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import "../admin.css";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };
export default async function Login() {
  if (await isAdmin()) redirect("/admin");
  return (
    <main className="login">
      <Logo {...brandOf(await getSettings())} />
      <h1>Admin</h1>
      <ActionForm action={signIn} className="stack">
        <Field name="password" label="Password" type="password" autoComplete="current-password" autoFocus />
        <Submit className="btn wide" busy="Signing in…">Sign in</Submit>
      </ActionForm>
    </main>
  );
}
