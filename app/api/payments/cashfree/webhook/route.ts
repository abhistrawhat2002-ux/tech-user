import { NextResponse } from "next/server"
import { isSupabaseAdminConfigured, supabaseAdmin } from "@/lib/supabase-admin"
import {
  isCashfreeConfigured,
  paymentMethodLabel,
  verifyCashfreeWebhookSignature,
} from "@/lib/cashfree"
import {
  markCashfreePaymentStatus,
  markCashfreePaymentSuccess,
} from "@/lib/cashfree-payments"

type WebhookPayload = {
  type?: string
  data?: {
    order?: { order_id?: string; order_amount?: number; order_currency?: string }
    payment?: {
      cf_payment_id?: string | number
      payment_status?: string
      payment_amount?: number
      payment_currency?: string
      payment_group?: string | null
      payment_method?: Record<string, unknown> | null
    }
  }
}

function ok() {
  return NextResponse.json({ received: true }, { status: 200, headers: { "Cache-Control": "no-store" } })
}

export async function POST(request: Request) {
  if (!isCashfreeConfigured() || !isSupabaseAdminConfigured) {
    console.error("[cashfree webhook] Cashfree or Supabase admin environment is not configured.")
    return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 })
  }

  // Signature is computed over the raw body, so read it as text before parsing.
  const rawBody = await request.text()
  const signature = request.headers.get("x-webhook-signature")
  const timestamp = request.headers.get("x-webhook-timestamp")
  if (!verifyCashfreeWebhookSignature(rawBody, signature, timestamp)) {
    console.warn("[cashfree webhook] signature verification failed")
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 })
  }

  let payload: WebhookPayload
  try {
    payload = JSON.parse(rawBody) as WebhookPayload
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 })
  }

  const order = payload.data?.order
  const payment = payload.data?.payment
  const orderId = typeof order?.order_id === "string" ? order.order_id : ""
  const paymentStatus = (payment?.payment_status ?? "").toUpperCase()
  if (!orderId || !payment || !paymentStatus) {
    // Other webhook types do not change payment state.
    return ok()
  }

  const { data: mapping, error: mappingError } = await supabaseAdmin
    .from("event_payment_orders")
    .select("payment_id,amount")
    .eq("order_id", orderId)
    .maybeSingle()
  if (mappingError) {
    console.error("[cashfree webhook] order lookup failed:", mappingError.message)
    return NextResponse.json({ error: "Database error." }, { status: 500 })
  }
  if (!mapping) {
    console.warn("[cashfree webhook] unknown order:", orderId)
    return ok()
  }

  const paymentId = String((mapping as { payment_id: string }).payment_id)
  const { data: paymentRow, error: paymentError } = await supabaseAdmin
    .from("event_payments")
    .select("id,amount,status")
    .eq("id", paymentId)
    .maybeSingle()
  if (paymentError) {
    console.error("[cashfree webhook] payment lookup failed:", paymentError.message)
    return NextResponse.json({ error: "Database error." }, { status: 500 })
  }
  if (!paymentRow) {
    console.warn("[cashfree webhook] payment missing for order:", orderId)
    return ok()
  }

  const amount = Number((paymentRow as { amount: number }).amount)
  const webhookAmount = Number(payment?.payment_amount ?? order?.order_amount)
  if (Number.isFinite(webhookAmount) && Math.abs(amount - webhookAmount) >= 0.01) {
    console.error(
      `[cashfree webhook] amount mismatch for order ${orderId}: expected ${amount}, received ${webhookAmount}`
    )
    return ok()
  }

  try {
    if (paymentStatus === "SUCCESS") {
      if (payment?.cf_payment_id === undefined || payment?.cf_payment_id === null) {
        console.error("[cashfree webhook] success webhook has no cf_payment_id for order:", orderId)
        return ok()
      }
      await markCashfreePaymentSuccess(paymentId, String(payment.cf_payment_id), paymentMethodLabel(payment))
    } else if (paymentStatus === "FAILED") {
      await markCashfreePaymentStatus(paymentId, "failed")
    }
  } catch (error) {
    console.error(
      "[cashfree webhook] could not update payment:",
      error instanceof Error ? error.message : error
    )
    // Return 500 so Cashfree retries the webhook.
    return NextResponse.json({ error: "Could not update payment." }, { status: 500 })
  }

  return ok()
}
