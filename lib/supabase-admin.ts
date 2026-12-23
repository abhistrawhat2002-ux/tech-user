import "server-only"

import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const secretKey = process.env.SUPABASE_SECRET_KEY

/**
 * Server-only client used by the Cashfree order, verify, and webhook routes to
 * read and update event_payments. Requires SUPABASE_SECRET_KEY, which must
 * never be exposed to the browser.
 */
export const isSupabaseAdminConfigured = Boolean(supabaseUrl && secretKey)

export const supabaseAdmin = createClient(
  supabaseUrl || "http://127.0.0.1:54321",
  secretKey || "supabase-secret-key-not-configured",
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  }
)
