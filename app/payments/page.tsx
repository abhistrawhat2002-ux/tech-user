import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import ParticipantNav from "../participant/ParticipantNav";
import { requireParticipant } from "../participant/requireParticipant";
import PaymentsPanel, { type PaymentRegistration } from "./PaymentsPanel";

export const metadata: Metadata = {
  title: "Payments | Tech Samprathi 2K27",
};

export default function PaymentsPage() {
  return (
    <Suspense fallback={<main className="event-loading" role="status">Loading your payments...</main>}>
      <PaymentsContent />
    </Suspense>
  );
}

async function PaymentsContent() {
  await connection();
  const { supabase } = await requireParticipant("/payments");
  const { data, error } = await supabase
    .from("event_registrations")
    .select(
      "id,participant_name,team_name,registered_at,status,events(title,event_date,venue),event_payments(amount,status,transaction_id)",
    )
    .order("registered_at", { ascending: false });

  if (error) {
    throw new Error(`Could not load your payment details: ${error.message}`);
  }

  return (
    <main className="event-shell min-h-screen py-14 sm:py-20">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
        Participant dashboard
      </p>
      <h1 className="mt-4 text-4xl font-black tracking-[-0.05em] sm:text-6xl">
        Payments
      </h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--muted)]">
        Submit a UPI transaction reference and check whether the organizers have verified your payment.
      </p>
      {process.env.NEXT_PUBLIC_UPI_ID && (
        <p className="mt-4 text-base text-[var(--muted)]">
          Pay to UPI ID <strong className="text-[var(--foreground)]">{process.env.NEXT_PUBLIC_UPI_ID}</strong>
          {process.env.NEXT_PUBLIC_UPI_NAME ? ` · ${process.env.NEXT_PUBLIC_UPI_NAME}` : ""}.
        </p>
      )}
      <ParticipantNav active="payments" />
      <PaymentsPanel registrations={(data ?? []) as PaymentRegistration[]} />
    </main>
  );
}
