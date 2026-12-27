import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

/**
 * Where invitation and password reset emails lead, once their templates point here (see LAUNCH-CHECKLIST.md).
 * Works on any device, unlike /auth/callback, which needs the browser that asked for the email.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  if (token && (type === "invite" || type === "recovery")) {
    const { error } = await (await supabase()).auth.verifyOtp({ token_hash: token, type });
    if (!error) return NextResponse.redirect(new URL("/admin/password", url.origin));
  }
  return NextResponse.redirect(new URL("/admin/login?link=expired", url.origin));
}
