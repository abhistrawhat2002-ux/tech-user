import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import RegistrationEventCards from "./RegistrationEventCards";
import { getEventCatalogForDisplay } from "../events/public-data";
import ParticipantNav from "../participant/ParticipantNav";
import { requireParticipant } from "../participant/requireParticipant";

export const metadata: Metadata = {
  title: "Your events | Tech Samprathi 2K27",
};

export default function ParticipantHomePage() {
  return (
    <Suspense fallback={<main className="event-loading" role="status">Loading your events...</main>}>
      <ParticipantHomeContent />
    </Suspense>
  );
}

async function ParticipantHomeContent() {
  await connection();
  const { user } = await requireParticipant("/home");
  const { events, warning } = await getEventCatalogForDisplay();
  const metadataName = user.user_metadata.full_name;
  const displayName =
    typeof metadataName === "string" && metadataName.trim()
      ? metadataName.trim()
      : user.email ?? "there";

  return (
    <main>
      <section className="event-shell pb-14 pt-24 sm:pb-20 sm:pt-28">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
          Participant dashboard
        </p>
        <h1 className="mt-4 text-[clamp(2.5rem,6vw,5rem)] font-black leading-[0.95] tracking-[-0.05em]">
          Welcome, {displayName}.
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[var(--muted)]">
          Browse the published events and manage your registrations, payments, and profile.
        </p>
        <ParticipantNav active="events" />
      </section>
      <RegistrationEventCards events={events} warning={warning} />
    </main>
  );
}
