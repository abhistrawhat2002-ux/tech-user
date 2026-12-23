"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  LuCircleAlert,
  LuCircleCheck,
  LuCircleX,
  LuClock3,
} from "react-icons/lu";
import { openCashfreeCheckout } from "@/lib/cashfree-client";

type PaymentStatus = "pending" | "success" | "failed" | "expired" | "not_required";

type PaymentRecord = {
  id: string;
  amount: number | string;
  status: PaymentStatus;
  transaction_id: string | null;
  payment_method: string | null;
  payment_provider: string | null;
  cashfree_order_id: string | null;
  created_at: string | null;
};

type EventSummary = {
  title: string;
};

type PaymentResult = {
  status: PaymentStatus | "error";
  message: string;
  orderId?: string;
};

type CashfreeVerification = {
  registrationId?: string;
  status: PaymentStatus;
  transactionId?: string | null;
  paymentMethod?: string | null;
  provider?: string | null;
};

export type PaymentRegistration = {
  id: string;
  status: string;
  events: EventSummary | EventSummary[] | null;
  event_payments: PaymentRecord | PaymentRecord[] | null;
};

function firstRelation<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

function formatDateTime(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const statusLabels: Record<PaymentStatus, string> = {
  pending: "Pending",
  success: "Success",
  failed: "Failed",
  expired: "Expired",
  not_required: "No payment required",
};

const statusClasses: Record<PaymentStatus, string> = {
  pending: "border-amber-400/40 text-amber-300",
  success: "border-emerald-400/40 text-emerald-300",
  failed: "border-red-400/40 text-red-300",
  expired: "border-[var(--border)] text-[var(--muted)]",
  not_required: "border-[var(--border)] text-[var(--muted)]",
};

function paymentResultMessage(status: PaymentStatus) {
  switch (status) {
    case "success":
      return "Your payment is confirmed. Your event registration is complete.";
    case "failed":
      return "Cashfree could not complete this payment. You can try paying again from this page.";
    case "expired":
      return "This payment session expired. Start a new payment from this page to try again.";
    case "not_required":
      return "No payment is due for this registration.";
    case "pending":
      return "Cashfree has not confirmed the payment yet. Check the status again shortly; avoid making another registration.";
  }
}

async function fetchCashfreePaymentStatus(orderId: string) {
  const response = await fetch("/api/payments/cashfree/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId }),
  });
  const result = (await response.json()) as {
    payment?: CashfreeVerification | null;
    error?: string;
  };
  if (!response.ok) throw new Error(result.error ?? "Could not check the payment status.");
  return result.payment ?? null;
}

function PaymentStatusDialog({
  result,
  checking,
  onClose,
  onCheckAgain,
}: {
  result: PaymentResult | null;
  checking: boolean;
  onClose: () => void;
  onCheckAgain: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (result && !dialog.open) dialog.showModal();
    if (!result && dialog.open) dialog.close();
  }, [result]);

  const isFailure = result?.status === "failed" || result?.status === "error";
  const isSuccess = result?.status === "success" || result?.status === "not_required";
  const ResultIcon = isSuccess
    ? LuCircleCheck
    : isFailure
      ? LuCircleX
      : result?.status === "pending"
        ? LuClock3
        : LuCircleAlert;
  const title =
    result?.status === "success"
      ? "Payment successful"
      : result?.status === "failed"
        ? "Payment unsuccessful"
        : result?.status === "expired"
          ? "Payment session expired"
          : result?.status === "not_required"
            ? "Registration confirmed"
            : result?.status === "pending"
              ? "Payment processing"
              : "Payment status";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cashfree-result-title"
      aria-describedby="cashfree-result-description"
      onClose={onClose}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(92vw,28rem)] max-w-none overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-0 text-[var(--foreground)] shadow-2xl backdrop:bg-black/70"
    >
      {result && (
        <div className="space-y-5 p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span
              className={`grid size-12 shrink-0 place-items-center rounded-full ${
                isSuccess
                  ? "bg-emerald-500/15 text-emerald-400"
                  : isFailure
                    ? "bg-red-500/15 text-red-400"
                    : "bg-amber-500/15 text-amber-400"
              }`}
            >
              <ResultIcon aria-hidden="true" className="size-6" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
                Cashfree payment
              </p>
              <h2 id="cashfree-result-title" className="mt-1 text-xl font-bold sm:text-2xl">
                {title}
              </h2>
            </div>
          </div>
          <p id="cashfree-result-description" className="text-sm leading-relaxed text-[var(--muted)]">
            {result.message}
          </p>
          {result.orderId && (
            <p className="break-all rounded-xl bg-[var(--surface-soft)] p-3 font-mono text-xs text-[var(--muted)]">
              Order ID: {result.orderId}
            </p>
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-xl bg-[var(--surface-soft)] px-4 text-sm font-semibold transition-colors hover:bg-[var(--background)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              Close
            </button>
            {(result.status === "pending" || result.status === "error") && result.orderId && (
              <button
                type="button"
                onClick={onCheckAgain}
                disabled={checking}
                className="min-h-11 rounded-xl bg-[var(--accent)] px-4 text-sm font-bold text-[var(--button-foreground)] transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                {checking ? "Checking..." : "Check status again"}
              </button>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}

export default function PaymentsPanel({
  registrations,
  initialOrderId,
}: {
  registrations: PaymentRegistration[];
  initialOrderId?: string;
}) {
  const [items, setItems] = useState(registrations);
  const [messages, setMessages] = useState<
    Record<string, { text: string; isError: boolean }>
  >({});
  const [payingId, setPayingId] = useState("");
  const [verifying, setVerifying] = useState(Boolean(initialOrderId));
  const [paymentResult, setPaymentResult] = useState<PaymentResult | null>(null);
  const verificationTokenRef = useRef(0);

  function updatePayment(registrationId: string, patch: Partial<PaymentRecord>) {
    setItems((current) =>
      current.map((item) => {
        if (item.id !== registrationId) return item;
        const payment = firstRelation(item.event_payments);
        if (!payment) return item;
        return { ...item, event_payments: { ...payment, ...patch } };
      }),
    );
  }

  const verifyOrder = useCallback(async (orderId: string) => {
    const token = ++verificationTokenRef.current;
    try {
      const payment = await fetchCashfreePaymentStatus(orderId);
      if (token !== verificationTokenRef.current) return;
      if (!payment) {
        setPaymentResult({
          status: "pending",
          orderId,
          message: "We could not find a final payment result yet. Check the status again shortly.",
        });
        return;
      }
      const { registrationId, status, transactionId, paymentMethod, provider } = payment;
      if (registrationId) {
        setItems((current) =>
          current.map((item) => {
            if (item.id !== registrationId) return item;
            const payment = firstRelation(item.event_payments);
            if (!payment) return item;
            return {
              ...item,
              event_payments: {
                ...payment,
                status,
                transaction_id: transactionId ?? null,
                payment_method: paymentMethod ?? null,
                payment_provider: provider ?? null,
              },
            };
          }),
        );
      }
      setPaymentResult({
        status,
        orderId,
        message: paymentResultMessage(status),
      });
    } catch (error) {
      if (token === verificationTokenRef.current) {
        setPaymentResult({
          status: "error",
          orderId,
          message:
            error instanceof Error
              ? `We could not verify the payment: ${error.message}`
              : "We could not verify the payment. Try checking again.",
        });
      }
    } finally {
      if (token === verificationTokenRef.current) setVerifying(false);
    }
  }, []);

  useEffect(() => {
    if (!initialOrderId) return;
    const orderId = initialOrderId;
    async function verifyReturnedOrder() {
      await verifyOrder(orderId);
    }
    void verifyReturnedOrder();
    return () => {
      verificationTokenRef.current += 1;
    };
  }, [initialOrderId, verifyOrder]);

  function checkPaymentAgain() {
    if (paymentResult?.orderId) {
      setVerifying(true);
      void verifyOrder(paymentResult.orderId);
    }
  }

  async function payWithCashfree(registration: PaymentRegistration) {
    setPayingId(registration.id);
    setMessages((current) => ({ ...current, [registration.id]: { text: "", isError: false } }));
    let orderId: string | undefined;
    try {
      const response = await fetch("/api/payments/cashfree/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registrationId: registration.id }),
      });
      const result = (await response.json()) as {
        paymentSessionId?: string;
        mode?: "sandbox" | "production";
        paid?: boolean;
        paymentStatus?: PaymentStatus;
        orderId?: string;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(result.error ?? "The payment could not be started.");
      }
      orderId = result.orderId;
      if (result.paid) {
        const nextStatus = result.paymentStatus ?? "success";
        updatePayment(registration.id, { status: nextStatus });
        setPaymentResult({
          status: nextStatus,
          message: paymentResultMessage(nextStatus),
        });
        return;
      }
      if (!result.paymentSessionId) {
        throw new Error("Cashfree did not return a payment session.");
      }
      updatePayment(registration.id, {
        status: "pending",
        ...(orderId ? { cashfree_order_id: orderId } : {}),
        payment_provider: "cashfree",
      });
      const checkoutResult = await openCashfreeCheckout({
        paymentSessionId: result.paymentSessionId,
        mode: result.mode === "production" ? "production" : "sandbox",
      });
      if (checkoutResult.redirect !== true && orderId) {
        setVerifying(true);
        await verifyOrder(orderId);
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? `Payment could not be started: ${error.message}`
          : "Payment could not be started.";
      setMessages((current) => ({
        ...current,
        [registration.id]: {
          text: message,
          isError: true,
        },
      }));
      setPaymentResult({ status: "error", message, orderId });
    } finally {
      setPayingId("");
    }
  }

  const transactions = items.flatMap((registration) => {
    const payment = firstRelation(registration.event_payments);
    if (!payment) return [];
    const event = firstRelation(registration.events);
    return [{ registration, payment, eventTitle: event?.title ?? "Event registration" }];
  });

  if (transactions.length === 0) {
    return (
      <>
        <section className="mt-12 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8">
          <h2 className="text-2xl font-bold">No transactions yet</h2>
          <p className="mt-3 text-[var(--muted)]">
            Register for an event to see its payment transaction here.
          </p>
          <Link href="/home" className="mt-5 inline-flex font-semibold text-[var(--accent)] underline underline-offset-4">
            Browse events
          </Link>
        </section>
        <PaymentStatusDialog
          result={paymentResult}
          checking={verifying}
          onClose={() => setPaymentResult(null)}
          onCheckAgain={checkPaymentAgain}
        />
      </>
    );
  }

  return (
    <>
    <section className="mt-12 grid gap-4" aria-label="Payment transactions">
      {verifying && (
        <p role="status" className="text-sm text-[var(--muted)]">
          Checking your payment status with Cashfree...
        </p>
      )}
      {transactions.map(({ registration, payment, eventTitle }) => {
        const status = payment.status;
        const canPay =
          registration.status === "registered" &&
          (status === "pending" || status === "failed" || status === "expired");
        const message = messages[registration.id];

        return (
          <article
            key={registration.id}
            className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl font-bold">{eventTitle}</h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {formatDateTime(payment.created_at)}
                  {payment.payment_method ? ` · ${payment.payment_method}` : ""}
                </p>
              </div>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusClasses[status]}`}
              >
                {statusLabels[status]}
              </span>
            </div>

            <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs uppercase tracking-wide text-[var(--muted)]">Amount</dt>
                <dd className="mt-0.5 text-lg font-bold">
                  ₹{Number(payment.amount).toLocaleString("en-IN")}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs uppercase tracking-wide text-[var(--muted)]">Transaction ID</dt>
                <dd className="mt-0.5 truncate font-mono text-xs" title={payment.transaction_id ?? undefined}>
                  {payment.transaction_id || "—"}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs uppercase tracking-wide text-[var(--muted)]">Cashfree order ID</dt>
                <dd className="mt-0.5 truncate font-mono text-xs" title={payment.cashfree_order_id ?? undefined}>
                  {payment.cashfree_order_id || "—"}
                </dd>
              </div>
            </dl>

            {canPay && (
              <div className="mt-5 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => void payWithCashfree(registration)}
                  disabled={payingId === registration.id}
                  className="rounded-xl bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--button-foreground)] disabled:opacity-60"
                >
                  {payingId === registration.id
                    ? "Opening Cashfree..."
                    : `Pay ₹${Number(payment.amount).toLocaleString("en-IN")} with Cashfree`}
                </button>
                <p className="text-sm text-[var(--muted)]">
                  You will be redirected to Cashfree&apos;s secure checkout.
                </p>
              </div>
            )}
            {message?.text && (
              <p
                role={message.isError ? "alert" : "status"}
                className={`mt-3 text-sm ${message.isError ? "text-red-400" : "text-[var(--accent)]"}`}
              >
                {message.text}
              </p>
            )}
          </article>
        );
      })}

      <p className="text-sm text-[var(--muted)]">
        Payments are processed securely by Cashfree. Your payment status updates automatically after a successful payment.
      </p>
    </section>
    <PaymentStatusDialog
      result={paymentResult}
      checking={verifying}
      onClose={() => setPaymentResult(null)}
      onCheckAgain={checkPaymentAgain}
    />
    </>
  );
}
