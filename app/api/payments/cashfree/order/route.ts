import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { isSupabaseAdminConfigured, supabaseAdmin } from "@/lib/supabase-admin"
import {
  cashfreeMode,
  createCashfreeOrder,
  getCashfreeOrder,
  isCashfreeConfigured,
} from "@/lib/cashfree"
import { reconcileCashfreePayment } from "@/lib/cashfree-payments"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

type Relation<T> = T | T[] | null

function one<T>(value: Relation<T> | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

type RegistrationRow = {
  id: string
  auth_user_id: string | null
  participant_name: string
  participant_email: string
  participant_phone: string
  status: string
  events: Relation<{ title: string }>
  event_payments: Relation<{
    id: string
    amount: number
    status: string
    payment_provider: string
    cashfree_order_id: string | null
  }>
}

export async function POST(request: Request) {
  if (!isCashfreeConfigured() || !isSupabaseAdminConfigured) {
    console.error("[cashfree] Cashfree or Supabase admin environment is not configured.")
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
  const registrationId =
    typeof body === "object" && body !== null && typeof (body as { registrationId?: unknown }).registrationId === "string"
      ? (body as { registrationId: string }).registrationId.trim()
      : ""
  if (!UUID_PATTERN.test(registrationId)) {
    return NextResponse.json({ error: "Choose a valid registration." }, { status: 400 })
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
    return NextResponse.json({ error: "Log in before paying for a registration." }, { status: 401 })
  }

  const { data: registrationData, error: registrationError } = await supabaseAdmin
    .from("event_registrations")
    .select(
      "id,auth_user_id,participant_name,participant_email,participant_phone,status,events(title),event_payments(id,amount,status,payment_provider,cashfree_order_id)"
    )
    .eq("id", registrationId)
    .maybeSingle()

  if (registrationError) {
    console.error("[cashfree] registration lookup failed:", registrationError.message)
    return NextResponse.json({ error: "The registration could not be checked right now." }, { status: 500 })
  }
  const registration = registrationData as unknown as RegistrationRow | null
  if (!registration) {
    return NextResponse.json({ error: "Registration not found." }, { status: 404 })
  }
  if (registration.auth_user_id !== user.id) {
    return NextResponse.json({ error: "You can only pay for your own registration." }, { status: 403 })
  }
  if (registration.status !== "registered") {
    return NextResponse.json({ error: "This registration is not active." }, { status: 409 })
  }

  const payment = one(registration.event_payments)
  if (!payment) {
    return NextResponse.json({ error: "No payment record exists for this registration." }, { status: 404 })
  }
  if (payment.status === "success" || payment.status === "not_required") {
    return NextResponse.json(
      { paid: true, paymentStatus: payment.status },
      { status: 200, headers: { "Cache-Control": "private, no-store" } }
    )
  }

  const amount = Number(payment.amount)
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "This registration does not need a payment." }, { status: 409 })
  }

  const eventTitle = one(registration.events)?.title ?? "Event registration"

  try {
    // Reuse an active Cashfree order for this payment so the participant does
    // not create several unpaid orders for one registration.
    if (payment.cashfree_order_id) {
      try {
        const existingOrder = await getCashfreeOrder(payment.cashfree_order_id)
        if (existingOrder.order_status === "PAID") {
          const reconciled = await reconcileCashfreePayment(payment.id, payment.cashfree_order_id)
          return NextResponse.json(
            {
              paid: true,
              paymentStatus: reconciled?.status ?? "success",
            },
            { status: 200, headers: { "Cache-Control": "private, no-store" } }
          )
        }
        if (existingOrder.order_status === "ACTIVE" && existingOrder.payment_session_id) {
          const { error: resetError } = await supabaseAdmin
            .from("event_payments")
            .update({ status: "pending", payment_provider: "cashfree" })
            .eq("id", payment.id)
            .neq("status", "success")
          if (resetError) {
            console.error("[cashfree] payment retry reset failed:", resetError.message)
            return NextResponse.json({ error: "The payment could not be started." }, { status: 500 })
          }
          return NextResponse.json(
            {
              paymentSessionId: existingOrder.payment_session_id,
              orderId: payment.cashfree_order_id,
              mode: cashfreeMode,
            },
            { status: 200, headers: { "Cache-Control": "private, no-store" } }
          )
        }
      } catch (error) {
        console.warn(
          "[cashfree] could not reuse existing order; creating a new one:",
          error instanceof Error ? error.message : error
        )
      }
    }

    const orderId = `evt_${registrationId.replace(/-/g, "").slice(0, 20)}_${Date.now().toString(36)}`
    const origin = new URL(request.url).origin
    const returnUrl = `${origin}/payments?order_id={order_id}`

    const order = await createCashfreeOrder({
      orderId,
      amount,
      customerId: user.id,
      customerName: registration.participant_name,
      customerEmail: registration.participant_email || user.email || "",
      customerPhone: registration.participant_phone,
      returnUrl,
      note: `${eventTitle} registration`,
    })

    if (!order.payment_session_id) {
      throw new Error("Cashfree did not return a payment session.")
    }

    const { error: mappingError } = await supabaseAdmin
      .from("event_payment_orders")
      .insert({ order_id: orderId, payment_id: payment.id, amount })
    if (mappingError) {
      console.error("[cashfree] payment order mapping insert failed:", mappingError.message)
      return NextResponse.json({ error: "The payment could not be started." }, { status: 500 })
    }

    const { error: updateError } = await supabaseAdmin
      .from("event_payments")
      .update({
        cashfree_order_id: orderId,
        payment_provider: "cashfree",
        status: "pending",
      })
      .eq("id", payment.id)
      .neq("status", "success")
    if (updateError) {
      console.error("[cashfree] payment order id update failed:", updateError.message)
      return NextResponse.json({ error: "The payment could not be started." }, { status: 500 })
    }

    return NextResponse.json(
      {
        paymentSessionId: order.payment_session_id,
        orderId,
        mode: cashfreeMode,
      },
      { status: 200, headers: { "Cache-Control": "private, no-store" } }
    )
  } catch (error) {
    console.error("[cashfree] create order failed:", error instanceof Error ? error.message : error)
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `The payment could not be started: ${error.message}`
            : "The payment could not be started.",
      },
      { status: 502 }
    )
  }
}
