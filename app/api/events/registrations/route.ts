import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function GET() {
  const supabase = await createSupabaseServerClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError && !/auth session missing/i.test(authError.message)) {
    console.error("[event registration] could not verify Supabase session:", authError.message)
    return NextResponse.json({ error: "Could not verify your event account." }, { status: 503 })
  }
  if (!user?.email) {
    return NextResponse.json({ error: "Log in to check your registrations." }, { status: 401 })
  }

  const { data: registrations, error: registrationError } = await supabase
    .from("event_registrations")
    .select("id,event_id,reference_code,registered_at")
    .eq("auth_user_id", user.id)
    .eq("status", "registered")
    .order("registered_at", { ascending: false })

  if (registrationError) {
    console.error("[event registration] registration status lookup failed:", registrationError.message)
    return NextResponse.json({ error: "Your registration status could not be checked." }, { status: 500 })
  }

  const activeRegistrations = registrations ?? []
  if (!activeRegistrations.length) {
    return NextResponse.json(
      { registrations: {} },
      { headers: { "Cache-Control": "private, no-store" } }
    )
  }

  const { data: payments, error: paymentError } = await supabase
    .from("event_payments")
    .select("registration_id,status")
    .in("registration_id", activeRegistrations.map((registration) => registration.id))

  if (paymentError) {
    console.error("[event registration] payment status lookup failed:", paymentError.message)
    return NextResponse.json({ error: "Your payment status could not be checked." }, { status: 500 })
  }

  const paymentStatuses = new Map(
    (payments ?? []).map((payment) => [payment.registration_id, payment.status])
  )
  const statusesByEvent: Record<string, {
    id: string
    referenceCode: string
    paymentStatus: string | null
  }> = {}

  for (const registration of activeRegistrations) {
    const paymentStatus = paymentStatuses.get(registration.id) ?? null
    const existing = statusesByEvent[registration.event_id]
    const isCompleted = paymentStatus === "success" || paymentStatus === "not_required"
    const existingIsCompleted =
      existing?.paymentStatus === "success" || existing?.paymentStatus === "not_required"

    if (!existing || (isCompleted && !existingIsCompleted)) {
      statusesByEvent[registration.event_id] = {
        id: registration.id,
        referenceCode: registration.reference_code,
        paymentStatus,
      }
    }
  }

  return NextResponse.json(
    { registrations: statusesByEvent },
    { headers: { "Cache-Control": "private, no-store" } }
  )
}
