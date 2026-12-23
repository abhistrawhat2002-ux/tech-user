import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import ParticipantNav from "../participant/ParticipantNav";
import { requireParticipant } from "../participant/requireParticipant";
import PaymentsPanel, { type PaymentRegistration } from "./PaymentsPanel";

export const metadata: Metadata = {
  title: "Payments | Tech Samprathi 2K27",
};

export default function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ order_id?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<main className="event-loading" role="status">Loading your payments...</main>}>
      <PaymentsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PaymentsContent({
  searchParams,
}: {
  searchParams: Promise<{ order_id?: string | string[] }>;
}) {
  await connection();
  const params = await searchParams;
  const orderId = typeof params.order_id === "string" ? params.order_id.trim() : "";
  const returnDestination = orderId
    ? `/payments?${new URLSearchParams({ order_id: orderId }).toString()}`
    : "/payments";
  const { supabase } = await requireParticipant(returnDestination);
  const { data, error } = await supabase
    .from("event_registrations")
    .select(
      "id,status,events(title),event_payments(id,amount,status,transaction_id,payment_method,payment_provider,cashfree_order_id,created_at)",
    )
    .order("registered_at", { ascending: false });

  if (error) {
    throw new Error(`Could not load your payment details: ${error.message}`);
  }

  return (
    <main className="event-shell min-h-screen pb-14 pt-24 sm:pb-20 sm:pt-28">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
        Participant dashboard
      </p>
      <h1 className="mt-4 text-4xl font-black tracking-[-0.05em] sm:text-6xl">
        Payments
      </h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--muted)]">
        View your payment transactions and their status.
      </p>
      <ParticipantNav active="payments" />
      <PaymentsPanel
        registrations={(data ?? []) as unknown as PaymentRegistration[]}
        initialOrderId={orderId || undefined}
      />
    </main>
  );
}
