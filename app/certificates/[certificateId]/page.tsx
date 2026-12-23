import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import PrintCertificateButton from "./PrintCertificateButton";
import { requireParticipant } from "../../participant/requireParticipant";

export const metadata: Metadata = {
  title: "Event Certificate | Tech Samprathi 2K27",
};

type Relation<T> = T | T[] | null;
type CertificateRow = {
  id: string;
  certificate_type: "participation" | "winner";
  winner_position: number | null;
  events: Relation<{ title: string; event_date: string; venue: string }>;
  event_registrations: Relation<{ participant_name: string; team_name: string | null }>;
};
type CertificateTheme = {
  title: string;
  ribbon: string;
  badge: string;
  accent: string;
  ink: string;
  borderStyle: "double" | "solid" | "groove";
  borderWidth: number;
};

function one<T>(relation: Relation<T>): T | null {
  return Array.isArray(relation) ? relation[0] ?? null : relation;
}

function ordinal(position: number) {
  const mod100 = position % 100;
  const suffix =
    mod100 >= 11 && mod100 <= 13
      ? "th"
      : position % 10 === 1
        ? "st"
        : position % 10 === 2
          ? "nd"
          : position % 10 === 3
            ? "rd"
            : "th";
  return `${position}${suffix}`;
}

function formatDate(value: string) {
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.valueOf())
    ? value
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "long" }).format(date);
}

function getCertificateTheme(type: CertificateRow["certificate_type"], position: number | null): CertificateTheme {
  if (type === "participation") {
    return {
      title: "Certificate of Participation",
      ribbon: "CELEBRATING PARTICIPATION",
      badge: "✓",
      accent: "#b9ff66",
      ink: "#42632f",
      borderStyle: "double",
      borderWidth: 10,
    };
  }
  if (position === 1) {
    return {
      title: "First Place Winner",
      ribbon: "FIRST PLACE · GOLD AWARD",
      badge: "1",
      accent: "#c99a24",
      ink: "#76570c",
      borderStyle: "double",
      borderWidth: 12,
    };
  }
  if (position === 2) {
    return {
      title: "Second Place Winner",
      ribbon: "SECOND PLACE · SILVER AWARD",
      badge: "2",
      accent: "#94a1b2",
      ink: "#465568",
      borderStyle: "solid",
      borderWidth: 8,
    };
  }
  if (position === 3) {
    return {
      title: "Third Place Winner",
      ribbon: "THIRD PLACE · BRONZE AWARD",
      badge: "3",
      accent: "#bd7044",
      ink: "#704021",
      borderStyle: "groove",
      borderWidth: 10,
    };
  }
  return {
    title: "Certificate of Achievement",
    ribbon: "EVENT ACHIEVEMENT",
    badge: "★",
    accent: "#b9ff66",
    ink: "#42632f",
    borderStyle: "double",
    borderWidth: 10,
  };
}

export default function CertificateDetailPage({
  params,
}: {
  params: Promise<{ certificateId: string }>;
}) {
  return (
    <Suspense fallback={<main className="event-loading" role="status">Loading your certificate...</main>}>
      <CertificateContent params={params} />
    </Suspense>
  );
}

async function CertificateContent({
  params,
}: {
  params: Promise<{ certificateId: string }>;
}) {
  await connection();
  const { certificateId } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(certificateId)) {
    notFound();
  }

  const { supabase, user } = await requireParticipant(`/certificates/${certificateId}`);
  const { data, error } = await supabase
    .from("event_certificates")
    .select(
      "id,certificate_type,winner_position,events!inner(title,event_date,venue),event_registrations!inner(participant_name,team_name,auth_user_id)",
    )
    .eq("id", certificateId)
    .eq("status", "published")
    .eq("event_registrations.auth_user_id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load this certificate: ${error.message}`);
  }
  if (!data) notFound();

  const certificate = data as CertificateRow;
  const event = one(certificate.events);
  const registration = one(certificate.event_registrations);
  const isWinner = certificate.certificate_type === "winner";
  const issuedTo = registration?.team_name
    ? `${registration.participant_name} · ${registration.team_name}`
    : registration?.participant_name ?? "Participant";
  const theme = getCertificateTheme(certificate.certificate_type, certificate.winner_position);

  return (
    <main className="event-shell min-h-screen pb-12 pt-24 sm:pb-16 sm:pt-28">
      <div className="certificate-no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/certificates" className="text-sm font-semibold text-[var(--muted)] hover:text-[var(--foreground)]">
          ← All certificates
        </Link>
        <PrintCertificateButton />
      </div>

      <section className="certificate-print">
        <div
          className="certificate-print-card relative mx-auto flex min-h-[72vh] max-w-5xl flex-col items-center justify-center overflow-hidden bg-white px-8 py-12 text-center text-[#172117] shadow-2xl sm:px-16"
          style={{ borderColor: theme.accent, borderStyle: theme.borderStyle, borderWidth: theme.borderWidth }}
        >
          <div className="absolute inset-3 border" style={{ borderColor: `${theme.accent}66` }} aria-hidden="true" />
          <p className="relative max-w-full break-words text-xs font-extrabold uppercase tracking-[0.2em] sm:tracking-[0.3em]" style={{ color: theme.ink }}>
            NNRG · Tech Samprathi 2K27
          </p>
          <p className="relative mt-5 text-xs font-bold uppercase tracking-[0.18em]" style={{ color: theme.ink }}>
            {theme.ribbon}
          </p>
          <div
            className="relative mt-4 grid size-16 place-items-center rounded-full border-2 text-2xl font-black"
            style={{ borderColor: theme.accent, backgroundColor: `${theme.accent}18`, color: theme.ink }}
            aria-hidden="true"
          >
            {theme.badge}
          </div>
          <h1 className="relative mt-6 max-w-full break-words text-3xl font-black uppercase tracking-[0.08em] sm:text-5xl sm:tracking-[0.12em]" style={{ color: theme.ink }}>
            {theme.title}
          </h1>
          <p className="relative mt-8 text-base text-[#5b665b]">This certificate is proudly presented to</p>
          <p className="relative mt-3 max-w-full break-words text-3xl font-bold text-[#20301f] sm:text-5xl">
            {issuedTo}
          </p>
          <p className="relative mt-6 max-w-2xl text-base leading-relaxed text-[#5b665b] sm:text-lg">
            {isWinner
              ? `for earning ${ordinal(certificate.winner_position ?? 1)} place based on the event results`
              : "in recognition of participation in"}
          </p>
          <h2 className="relative mt-2 max-w-3xl break-words text-2xl font-bold sm:text-3xl" style={{ color: theme.ink }}>
            {event?.title ?? "Event"}
          </h2>
          {event?.event_date && (
            <p className="relative mt-3 text-sm text-[#5b665b]">{formatDate(event.event_date)}</p>
          )}
          <div className="relative mt-12 flex w-full max-w-2xl items-end justify-between gap-8 text-left">
            <div className="border-t border-[#172117]/30 pt-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5b665b]">Event organizers</p>
              <p className="mt-1 text-sm font-bold">NNRG</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5b665b]">Certificate ID</p>
              <p className="mt-1 font-mono text-sm font-bold">{certificate.id.slice(0, 8).toUpperCase()}</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
