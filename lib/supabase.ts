import { createBrowserClient } from "@supabase/ssr"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey)

if (!isSupabaseConfigured) {
  console.error(
    "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local"
  )
}

/**
 * Browser client shared by every client component.
 *
 * Storage is cookies rather than localStorage so proxy.ts can read and refresh
 * the session before a protected page renders. Placeholder keys keep the module
 * importable, so a missing env var surfaces as a handled request error in the
 * UI instead of a blank screen at import time.
 *
 * The project uses a focused event schema. Generated database types should be
 * wired here only after they are regenerated from the target Supabase project.
 * Every query must handle `.error` explicitly rather than hiding failures with
 * empty-array fallbacks.
 */
export const supabase = createBrowserClient(
  supabaseUrl || "http://127.0.0.1:54321",
  supabasePublishableKey || "supabase-publishable-key-not-configured",
  { auth: { persistSession: true } }
)
