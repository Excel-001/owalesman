import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

/** Where the password reset email leads. Swaps the one-time code for a signed-in session. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "";
  // Only pages on this site, never an address someone slipped into the link.
  const to = /^\/admin(\/[\w/-]*)?$/.test(next) ? next : "/admin";
  if (code) {
    const { error } = await (await supabase()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(to, url.origin));
  }
  return NextResponse.redirect(new URL("/admin/login?link=expired", url.origin));
}
