import "server-only"

import { createHmac, timingSafeEqual } from "node:crypto"

/**
 * Cashfree Payment Gateway server helpers.
 *
 * CASHFREE_APP_ID, CASHFREE_SECRET_KEY, and CASHFREE_ENV are server-only.
 * CASHFREE_ENV is "sandbox" (default) or "production".
 */

const CASHFREE_API_VERSION = "2023-08-01"

const environment = (process.env.CASHFREE_ENV || "sandbox").trim().toLowerCase()

export const cashfreeMode: "sandbox" | "production" =
  environment === "production" ? "production" : "sandbox"

const cashfreeBaseUrl =
  cashfreeMode === "production"
    ? "https://api.cashfree.com/pg"
    : "https://sandbox.cashfree.com/pg"

export const cashfreeAppId = (process.env.CASHFREE_APP_ID || "").trim()
export const cashfreeSecretKey = (process.env.CASHFREE_SECRET_KEY || "").trim()

export function isCashfreeConfigured() {
  return Boolean(cashfreeAppId && cashfreeSecretKey)
}

export type CashfreeOrder = {
  order_id: string
  cf_order_id?: string
  order_status: "ACTIVE" | "PAID" | "EXPIRED" | "TERMINATED" | string
  order_amount: number
  payment_session_id?: string
}

export type CashfreePayment = {
  cf_payment_id: string | number
  payment_status: string
  payment_amount: number
  payment_time?: string
  payment_completion_time?: string
  payment_group?: string | null
  payment_method?: Record<string, unknown> | null
}

type CashfreeErrorBody = {
  message?: string
  code?: string
  details?: unknown
}

async function cashfreeFetch<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetch(`${cashfreeBaseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "x-api-version": CASHFREE_API_VERSION,
      "x-client-id": cashfreeAppId,
      "x-client-secret": cashfreeSecretKey,
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  })

  const text = await response.text()
  let body: unknown = null
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = null
  }

  if (!response.ok) {
    const errorBody = (body ?? {}) as CashfreeErrorBody
    const message =
      typeof errorBody.message === "string" && errorBody.message
        ? errorBody.message
        : `Cashfree request failed with status ${response.status}.`
    throw new Error(message)
  }

  return body as T
}

export async function createCashfreeOrder(params: {
  orderId: string
  amount: number
  customerId: string
  customerName: string
  customerEmail: string
  customerPhone: string
  returnUrl: string
  note?: string
}): Promise<CashfreeOrder> {
  return cashfreeFetch<CashfreeOrder>("/orders", {
    method: "POST",
    body: JSON.stringify({
      order_id: params.orderId,
      order_amount: params.amount,
      order_currency: "INR",
      customer_details: {
        customer_id: params.customerId,
        customer_name: params.customerName,
        customer_email: params.customerEmail,
        customer_phone: params.customerPhone,
      },
      order_meta: {
        return_url: params.returnUrl,
      },
      order_note: params.note ? params.note.slice(0, 200) : undefined,
    }),
  })
}

export async function getCashfreeOrder(orderId: string): Promise<CashfreeOrder> {
  return cashfreeFetch<CashfreeOrder>(`/orders/${encodeURIComponent(orderId)}`, {
    method: "GET",
  })
}

export async function getCashfreeOrderPayments(
  orderId: string
): Promise<CashfreePayment[]> {
  const result = await cashfreeFetch<CashfreePayment[] | null>(
    `/orders/${encodeURIComponent(orderId)}/payments`,
    { method: "GET" }
  )
  return Array.isArray(result) ? result : []
}

/**
 * Verifies the x-webhook-signature header.
 * signedPayload = x-webhook-timestamp + rawBody
 * expectedSignature = Base64(HMAC-SHA256(signedPayload, CASHFREE_SECRET_KEY))
 */
export function verifyCashfreeWebhookSignature(
  rawBody: string,
  signature: string | null,
  timestamp: string | null
): boolean {
  if (!signature || !timestamp || !cashfreeSecretKey) return false
  const expected = createHmac("sha256", cashfreeSecretKey)
    .update(timestamp + rawBody)
    .digest("base64")
  const expectedBuffer = Buffer.from(expected)
  const actualBuffer = Buffer.from(signature)
  if (expectedBuffer.length !== actualBuffer.length) return false
  return timingSafeEqual(expectedBuffer, actualBuffer)
}

export function paymentMethodLabel(
  payment: Pick<CashfreePayment, "payment_group" | "payment_method">
): string | null {
  if (payment.payment_group) return payment.payment_group
  const method = payment.payment_method
  if (method && typeof method === "object") {
    const key = Object.keys(method)[0]
    if (key) return key
  }
  return null
}
