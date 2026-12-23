import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { isSupabaseAdminConfigured, supabaseAdmin } from "@/lib/supabase-admin"
import { isCashfreeConfigured } from "@/lib/cashfree"
import { reconcileCashfreePayment } from "@/lib/cashfree-payments"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : ""
}

export async function POST(request: Request) {
  if (!isCashfreeConfigured() || !isSupabaseAdminConfigured) {
    return NextResponse.json(
      { error: "Online payments are not configured right now. Contact the organizers." },
      { status: 503 }
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Enter valid payment details." }, { status: 400 })
  }
  const values = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>
  const registrationId = text(values.registrationId)
  const orderId = text(values.orderId)
  if (!UUID_PATTERN.test(registrationId) && !orderId) {
    return NextResponse.json({ error: "Choose a valid payment." }, { status: 400 })
  }

  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()
  if (authError && !/auth session missing/i.test(authError.message)) {
    console.error("[cashfree] could not verify Supabase session:", authError.message)
    return NextResponse.json({ error: "Could not verify your account. Please try again." }, { status: 503 })
  }
  if (!user) {
    return NextResponse.json({ error: "Log in to check your payment." }, { status: 401 })
  }

  // Resolve the payment through the order mapping or the registration id, and
  // confirm it belongs to the signed-in participant before touching anything.
  let paymentId = ""
  if (orderId) {
    const { data: mapping, error: mappingError } = await supabaseAdmin
      .from("event_payment_orders")
      .select("payment_id")
      .eq("order_id", orderId)
      .maybeSingle()
    if (mappingError) {
      console.error("[cashfree] order mapping lookup failed:", mappingError.message)
      return NextResponse.json({ error: "The payment could not be checked right now." }, { status: 500 })
    }
    if (!mapping) {
      return NextResponse.json({ error: "Payment order not found." }, { status: 404 })
    }
    paymentId = String((mapping as { payment_id: string }).payment_id)
  } else {
    const { data: payment, error: paymentError } = await supabaseAdmin
      .from("event_payments")
      .select("id")
      .eq("registration_id", registrationId)
      .maybeSingle()
    if (paymentError) {
      console.error("[cashfree] payment lookup failed:", paymentError.message)
      return NextResponse.json({ error: "The payment could not be checked right now." }, { status: 500 })
    }
    if (!payment) {
      return NextResponse.json({ error: "Payment record not found." }, { status: 404 })
    }
    paymentId = String((payment as { id: string }).id)
  }

  const { data: ownerPayment, error: ownerError } = await supabaseAdmin
    .from("event_payments")
    .select("id,registration_id,event_registrations!inner(auth_user_id)")
    .eq("id", paymentId)
    .maybeSingle()
  if (ownerError) {
    console.error("[cashfree] payment ownership lookup failed:", ownerError.message)
    return NextResponse.json({ error: "The payment could not be checked right now." }, { status: 500 })
  }
  if (!ownerPayment) {
    return NextResponse.json({ error: "Payment record not found." }, { status: 404 })
  }
  const registrationRelation = (
    ownerPayment as { event_registrations: { auth_user_id: string | null } | { auth_user_id: string | null }[] }
  ).event_registrations
  const registrationOwner = Array.isArray(registrationRelation)
    ? registrationRelation[0]
    : registrationRelation
  if (registrationOwner?.auth_user_id !== user.id) {
    return NextResponse.json({ error: "You can only check your own payment." }, { status: 403 })
  }

  try {
    const reconciled = await reconcileCashfreePayment(paymentId, orderId || undefined)
    return NextResponse.json(
      {
        payment: reconciled
          ? {
              id: reconciled.id,
              registrationId: reconciled.registration_id,
              status: reconciled.status,
              amount: Number(reconciled.amount),
              transactionId: reconciled.transaction_id,
              paymentMethod: reconciled.payment_method,
              provider: reconciled.payment_provider,
            }
          : null,
      },
      { status: 200, headers: { "Cache-Control": "private, no-store" } }
    )
  } catch (error) {
    console.error("[cashfree] payment verification failed:", error instanceof Error ? error.message : error)
    return NextResponse.json(
      { error: "The payment status could not be checked right now. Try again in a moment." },
      { status: 502 }
    )
  }
}
