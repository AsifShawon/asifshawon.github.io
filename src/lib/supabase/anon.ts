import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Cookie-free Supabase client using only the public anon key.
 *
 * Use this for ALL public Server Components, `generateStaticParams`, and
 * `sitemap.ts`:
 *   1. Never reads `next/headers` cookies, so Next.js static generation and
 *      ISR (`export const revalidate = ...`) actually work.
 *   2. Never carries an admin session JWT, so even when the admin is signed
 *      in, public routes can NEVER read `private`, `draft`, or `private_notes`
 *      data.
 */
export function createAnonClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  return createSupabaseClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
