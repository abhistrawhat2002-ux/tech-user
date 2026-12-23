import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import Link from "next/link";
import ParticipantNav from "../participant/ParticipantNav";
import { requireParticipant } from "../participant/requireParticipant";

export const metadata: Metadata = {
  title: "Certificates | Tech Samprathi 2K27",
};

type Relation<T> = T | T[] | null;
type CertificateRow = {
  id: string;
  certificate_type: "participation" | "winner";
  winner_position: number | null;
  published_at: string | null;
  events: Relation<{ title: string; event_date: string }>;
  event_registrations: Relation<{ participant_name: string; team_name: string | null }>;
};

function one<T>(relation: Relation<T>): T | null {
  return Array.isArray(relation) ? relation[0] ?? null : relation;
}

export default function CertificatesPage() {
  return (
    <Suspense fallback={<main className="event-loading" role="status">Loading your certificates...</main>}>
      <CertificatesContent />
    </Suspense>
  );
}

async function CertificatesContent() {
  await connection();
  const { supabase, user } = await requireParticipant("/certificates");
  const { data, error } = await supabase
    .from("event_certificates")
    .select(
      "id,certificate_type,winner_position,published_at,events!inner(title,event_date),event_registrations!inner(participant_name,team_name,auth_user_id)",
    )
    .eq("status", "published")
    .eq("event_registrations.auth_user_id", user.id)
    .order("published_at", { ascending: false });

  if (error) {
    throw new Error(`Could not load your certificates: ${error.message}`);
  }

  const certificates = (data ?? []) as CertificateRow[];
  return (
    <main className="event-shell min-h-screen pb-14 pt-24 sm:pb-20 sm:pt-28">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
        Participant dashboard
      </p>
      <h1 className="mt-4 text-4xl font-black tracking-[-0.05em] sm:text-6xl">
        Your certificates
      </h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--muted)]">
        Published certificates are available here to view and save as PDF.
      </p>
      <ParticipantNav active="certificates" />

      {certificates.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center sm:p-12">
          <h2 className="text-xl font-bold">No certificates published yet</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            When your event organizer publishes a certificate, it will appear here.
          </p>
        </div>
      ) : (
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {certificates.map((certificate) => {
            const event = one(certificate.events);
            const registration = one(certificate.event_registrations);
            const isWinner = certificate.certificate_type === "winner";
            return (
              <article
                key={certificate.id}
                className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
              >
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
                  {isWinner ? "Certificate of achievement" : "Certificate of participation"}
                </p>
                <h2 className="mt-3 text-2xl font-bold">{event?.title ?? "Event certificate"}</h2>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  {registration?.participant_name ?? "Participant"}
                  {registration?.team_name ? ` · ${registration.team_name}` : ""}
                  {isWinner && certificate.winner_position ? ` · Place ${certificate.winner_position}` : ""}
                </p>
                <Link
                  href={`/certificates/${certificate.id}`}
                  className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--accent)] px-5 text-sm font-bold text-[var(--button-foreground)] transition-opacity hover:opacity-85"
                >
                  View and download
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
