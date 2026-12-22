import { NextResponse, type NextRequest } from "next/server"
import { safeNextPath } from "@/lib/auth-redirect"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get("code")
  const destination = safeNextPath(requestUrl.searchParams.get("next"))

  if (!code) {
    return NextResponse.redirect(new URL("/login?auth_error=callback", requestUrl.origin))
  }

  const supabase = await createSupabaseServerClient()
  const { error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) {
    console.error("[auth callback] Could not exchange the verification code:", error.message)
    return NextResponse.redirect(new URL("/login?auth_error=callback", requestUrl.origin))
  }

  return NextResponse.redirect(new URL(destination, requestUrl.origin))
}
