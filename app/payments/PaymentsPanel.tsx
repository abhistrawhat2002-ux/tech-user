"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";

type PaymentStatus = "pending" | "success" | "failed" | "expired" | "not_required";

type PaymentRecord = {
  amount: number | string;
  status: PaymentStatus;
  transaction_id: string | null;
};

type PaymentStatusNotice = {
  storageKey: string;
  title: string;
  message: string;
};

type EventSummary = {
  title: string;
  event_date: string | null;
  venue: string | null;
};

export type PaymentRegistration = {
  id: string;
  participant_name: string;
  team_name: string | null;
  registered_at: string;
  status: string;
  events: EventSummary | EventSummary[] | null;
  event_payments: PaymentRecord | PaymentRecord[] | null;
};

function firstRelation<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function createPaymentStatusNotice(
  registration: PaymentRegistration,
  payment: PaymentRecord,
): PaymentStatusNotice {
  const eventTitle = firstRelation(registration.events)?.title ?? "your event";
  const amount = `₹${Number(payment.amount).toLocaleString("en-IN")}`;
  const storageKey = `payment-status:${registration.id}:${payment.status}`;
  const messages: Record<PaymentStatus, { title: string; message: string }> = {
    pending: {
      title: "Payment awaiting verification",
      message: `Your ${amount} payment for ${eventTitle} is awaiting verification by the organizers.`,
    },
    success: {
      title: "Payment verified",
      message: `Your ${amount} payment for ${eventTitle} has been verified by the organizers.`,
    },
    failed: {
      title: "Payment marked failed",
      message: `The payment for ${eventTitle} was marked as failed. If money was deducted, contact the organizers before paying again.`,
    },
    expired: {
      title: "Payment expired",
      message: `The payment for ${eventTitle} has expired. Contact the organizers if you already completed the payment.`,
    },
    not_required: {
      title: "No payment required",
      message: `No payment is required for ${eventTitle}.`,
    },
  };

  return { storageKey, ...messages[payment.status] };
}

const paymentStatusLabels: Record<PaymentStatus, string> = {
  pending: "Awaiting verification",
  success: "Verified",
  failed: "Payment failed",
  expired: "Expired",
  not_required: "No payment required",
};

export default function PaymentsPanel({
  registrations,
}: {
  registrations: PaymentRegistration[];
}) {
  const [items, setItems] = useState(registrations);
  const [references, setReferences] = useState<Record<string, string>>({});
  const [messages, setMessages] = useState<
    Record<string, { text: string; isError: boolean }>
  >({});
  const [savingId, setSavingId] = useState("");
  const [statusNoticeQueue, setStatusNoticeQueue] = useState<PaymentStatusNotice[]>([]);
  const statusDialogRef = useRef<HTMLDialogElement>(null);
  const activeStatusNotice = statusNoticeQueue[0] ?? null;

  useEffect(() => {
    const unseenNotices = items.flatMap((registration) => {
      const payment = firstRelation(registration.event_payments);
      if (!payment) return [];

      const notice = createPaymentStatusNotice(registration, payment);
      try {
        if (window.localStorage.getItem(notice.storageKey) === "seen") return [];
      } catch (error) {
        console.error("Could not check previously viewed payment statuses.", error);
      }
      return [notice];
    });

    setStatusNoticeQueue((current) => {
      const queuedKeys = new Set(current.map((notice) => notice.storageKey));
      return [
        ...current,
        ...unseenNotices.filter((notice) => !queuedKeys.has(notice.storageKey)),
      ];
    });
  }, [items]);

  useEffect(() => {
    const dialog = statusDialogRef.current;
    if (!dialog) return;
    if (activeStatusNotice && !dialog.open) dialog.showModal();
    if (!activeStatusNotice && dialog.open) dialog.close();
  }, [activeStatusNotice]);

  function dismissStatusNotice() {
    if (!activeStatusNotice) return;

    try {
      window.localStorage.setItem(activeStatusNotice.storageKey, "seen");
    } catch (error) {
      console.error("Could not save the viewed payment status.", error);
    }
    setStatusNoticeQueue((current) =>
      current[0]?.storageKey === activeStatusNotice.storageKey ? current.slice(1) : current,
    );
  }

  async function submitReference(
    event: FormEvent<HTMLFormElement>,
    registration: PaymentRegistration,
  ) {
    event.preventDefault();
    const transactionId = references[registration.id]?.trim() ?? "";
    if (!transactionId) {
      setMessages((current) => ({
        ...current,
        [registration.id]: {
          text: "Enter the UPI transaction reference before submitting.",
          isError: true,
        },
      }));
      return;
    }

    setSavingId(registration.id);
    setMessages((current) => ({ ...current, [registration.id]: { text: "", isError: false } }));
    try {
      const { error } = await supabase.rpc("submit_event_payment_reference", {
        p_registration_id: registration.id,
        p_transaction_id: transactionId,
      });
      if (error) throw error;

      setItems((current) =>
        current.map((item) => {
          if (item.id !== registration.id) return item;
          const payment = firstRelation(item.event_payments);
          if (!payment) return item;
          return {
            ...item,
            event_payments: { ...payment, transaction_id: transactionId },
          };
        }),
      );
      setReferences((current) => ({ ...current, [registration.id]: transactionId }));
      setMessages((current) => ({
        ...current,
        [registration.id]: {
          text: "Reference submitted. The organizers will verify your payment.",
          isError: false,
        },
      }));
      const payment = firstRelation(registration.event_payments);
      if (payment) {
        setStatusNoticeQueue((current) => {
          const notice = createPaymentStatusNotice(registration, payment);
          return current.some((item) => item.storageKey === notice.storageKey)
            ? current
            : [{ ...notice, title: "Payment reference submitted" }, ...current];
        });
      }
    } catch (error) {
      setMessages((current) => ({
        ...current,
        [registration.id]: {
          text:
            error instanceof Error
              ? `Reference could not be submitted: ${error.message}`
              : "Reference could not be submitted.",
          isError: true,
        },
      }));
    } finally {
      setSavingId("");
    }
  }

  if (items.length === 0) {
    return (
      <section className="mt-12 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8">
        <h2 className="text-2xl font-bold">No payments yet</h2>
        <p className="mt-3 text-[var(--muted)]">
          Register for an event to see its payment details here.
        </p>
        <Link href="/home" className="mt-5 inline-flex font-semibold text-[var(--accent)] underline underline-offset-4">
          Browse events
        </Link>
      </section>
    );
  }

  return (
    <section className="mt-12 grid gap-5" aria-label="Event payments">
      {items.map((registration) => {
        const event = firstRelation(registration.events);
        const payment = firstRelation(registration.event_payments);
        const message = messages[registration.id];
        const canSubmitReference =
          payment?.status === "pending" && registration.status === "registered";

        return (
          <article
            key={registration.id}
            className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold">{event?.title ?? "Event registration"}</h2>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  Registered {formatDate(registration.registered_at)}
                  {registration.team_name ? ` · ${registration.team_name}` : ""}
                </p>
              </div>
              {payment && (
                <span className="rounded-full border border-[var(--border)] px-4 py-2 text-sm font-semibold">
                  {paymentStatusLabels[payment.status]}
                </span>
              )}
            </div>

            {payment ? (
              <>
                <p className="mt-5 text-lg">
                  Amount: <strong>₹{Number(payment.amount).toLocaleString("en-IN")}</strong>
                </p>
                {payment.transaction_id && (
                  <p className="mt-2 text-sm text-[var(--muted)]">
                    Submitted reference: {payment.transaction_id}
                  </p>
                )}
                {canSubmitReference && (
                  <form
                    className="mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"
                    onSubmit={(event) => submitReference(event, registration)}
                  >
                    <label className="text-sm font-semibold">
                      UPI transaction reference
                      <input
                        name="transactionId"
                        required
                        maxLength={120}
                        autoComplete="off"
                        value={
                          references[registration.id] ??
                          payment.transaction_id ??
                          ""
                        }
                        onChange={(event) =>
                          setReferences((current) => ({
                            ...current,
                            [registration.id]: event.target.value,
                          }))
                        }
                        className="mt-2 block min-h-12 w-full rounded-xl border border-[var(--border)] bg-transparent px-4 py-3 font-normal"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={savingId === registration.id}
                      className="self-end rounded-xl bg-[var(--accent)] px-6 py-3 font-bold text-[var(--button-foreground)] disabled:opacity-60"
                    >
                      {savingId === registration.id ? "Submitting..." : "Submit reference"}
                    </button>
                  </form>
                )}
                {message?.text && (
                  <p
                    role={message.isError ? "alert" : "status"}
                    className={`mt-4 text-sm ${message.isError ? "text-red-400" : "text-[var(--accent)]"}`}
                  >
                    {message.text}
                  </p>
                )}
              </>
            ) : (
              <p className="mt-5 text-sm text-[var(--muted)]">
                No payment record is available for this registration.
              </p>
            )}
          </article>
        );
      })}
      <p className="text-sm text-[var(--muted)]">
        Payment references are reviewed manually by the organizers. Submission does not mark a payment as verified.
      </p>
      <dialog
        ref={statusDialogRef}
        aria-labelledby="payment-status-dialog-title"
        aria-describedby="payment-status-dialog-description"
        onCancel={(event) => {
          event.preventDefault();
          dismissStatusNotice();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[min(92vw,32rem)] max-w-none overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-0 text-[var(--foreground)] shadow-2xl backdrop:bg-black/70"
      >
        {activeStatusNotice && (
          <div className="space-y-5 p-6 sm:p-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
                Payment status
              </p>
              <h2 id="payment-status-dialog-title" className="mt-2 text-2xl font-bold">
                {activeStatusNotice.title}
              </h2>
            </div>
            <p id="payment-status-dialog-description" className="text-sm leading-relaxed text-[var(--muted)]">
              {activeStatusNotice.message}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={dismissStatusNotice}
                className="min-h-11 rounded-full bg-[var(--accent)] px-5 font-bold text-[var(--button-foreground)]"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
