import "server-only"

import { supabaseAdmin } from "@/lib/supabase-admin"
import {
  getCashfreeOrder,
  getCashfreeOrderPayments,
  paymentMethodLabel,
} from "@/lib/cashfree"

export type CashfreePaymentRow = {
  id: string
  registration_id: string
  amount: number
  status: "pending" | "success" | "failed" | "expired" | "not_required"
  transaction_id: string | null
  payment_provider: "manual" | "cashfree"
  cashfree_order_id: string | null
  payment_method: string | null
}

const PAYMENT_COLUMNS =
  "id,registration_id,amount,status,transaction_id,payment_provider,cashfree_order_id,payment_method"

function amountMatches(expected: number, actual: number) {
  return Math.abs(Number(expected) - Number(actual)) < 0.01
}

function paymentTime(payment: { payment_time?: string; payment_completion_time?: string }) {
  const timestamp = Date.parse(payment.payment_completion_time ?? payment.payment_time ?? "")
  return Number.isNaN(timestamp) ? 0 : timestamp
}

export async function getPaymentById(paymentId: string) {
  const { data, error } = await supabaseAdmin
    .from("event_payments")
    .select(PAYMENT_COLUMNS)
    .eq("id", paymentId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return (data as CashfreePaymentRow | null) ?? null
}

export async function markCashfreePaymentSuccess(
  paymentId: string,
  cashfreePaymentId: string,
  method: string | null
): Promise<CashfreePaymentRow | null> {
  const { data, error } = await supabaseAdmin
    .from("event_payments")
    .update({
      status: "success",
      transaction_id: cashfreePaymentId,
      payment_method: method,
      payment_provider: "cashfree",
      verified_at: new Date().toISOString(),
    })
    .eq("id", paymentId)
    .neq("status", "success")
    .select(PAYMENT_COLUMNS)
    .maybeSingle()

  if (error) throw new Error(error.message)
  if (data) return data as CashfreePaymentRow
  // Already success (for example the webhook arrived before the return page).
  return getPaymentById(paymentId)
}

export async function markCashfreePaymentStatus(
  paymentId: string,
  status: "failed" | "expired"
): Promise<CashfreePaymentRow | null> {
  const { data, error } = await supabaseAdmin
    .from("event_payments")
    .update({ status })
    .eq("id", paymentId)
    .eq("status", "pending")
    .select(PAYMENT_COLUMNS)
    .maybeSingle()

  if (error) throw new Error(error.message)
  if (data) return data as CashfreePaymentRow
  return getPaymentById(paymentId)
}

/**
 * Re-reads the Cashfree order (or a given order for this payment) and mirrors
 * its state into event_payments. Used by the return page and as a safety net
 * when a webhook is delayed.
 */
export async function reconcileCashfreePayment(
  paymentId: string,
  orderIdOverride?: string
): Promise<CashfreePaymentRow | null> {
  const payment = await getPaymentById(paymentId)
  if (!payment) return null
  if (payment.status === "success" || payment.status === "not_required") return payment

  const orderId = orderIdOverride || payment.cashfree_order_id
  if (!orderId) return payment

  const order = await getCashfreeOrder(orderId)
  if (order.order_status === "PAID") {
    const payments = await getCashfreeOrderPayments(orderId)
    const successful = payments.find(
      (item) =>
        item.payment_status === "SUCCESS" &&
        amountMatches(payment.amount, item.payment_amount)
    )
    if (successful) {
      return markCashfreePaymentSuccess(
        payment.id,
        String(successful.cf_payment_id),
        paymentMethodLabel(successful)
      )
    }
    return payment
  } else if (order.order_status === "EXPIRED" && payment.status === "pending") {
    return markCashfreePaymentStatus(payment.id, "expired")
  }

  const payments = await getCashfreeOrderPayments(orderId)
  const latestAttempt = payments
    .filter((item) => amountMatches(payment.amount, item.payment_amount))
    .sort((left, right) => paymentTime(right) - paymentTime(left))[0]
  if (latestAttempt?.payment_status === "FAILED" && payment.status === "pending") {
    return markCashfreePaymentStatus(payment.id, "failed")
  }
  if (
    ["USER_DROPPED", "VOID", "CANCELLED"].includes(latestAttempt?.payment_status ?? "") &&
    payment.status === "pending"
  ) {
    return markCashfreePaymentStatus(payment.id, "expired")
  }

  return payment
}
