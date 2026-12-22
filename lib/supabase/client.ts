import { createBrowserClient } from "@supabase/ssr"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey)

export const supabase = createBrowserClient(
  supabaseUrl || "http://127.0.0.1:54321",
  supabasePublishableKey || "supabase-publishable-key-not-configured",
  { auth: { persistSession: true } }
)
