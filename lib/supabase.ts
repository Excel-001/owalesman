import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Supabase handles the admin sign-in only. Shop data goes through lib/db.ts.

export const supabaseUrl = () => process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
export const supabaseKey = () =>
  process.env.SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

/** A Supabase client tied to this request's cookies. Make a new one for each request. */
export async function supabase() {
  if (!supabaseUrl() || !supabaseKey()) throw new Error("SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are missing. See .env.example.");
  const jar = await cookies();
  return createServerClient(supabaseUrl(), supabaseKey(), {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(list) {
        // Pages cannot set cookies. That is fine: proxy.ts refreshes the session before pages run.
        try {
          for (const { name, value, options } of list) jar.set(name, value, options);
        } catch {}
      },
    },
  });
}
