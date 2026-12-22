import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  getEventCatalogForDisplay,
  getPublicCourses,
  type PublicCourse,
} from "../events/public-data";
import ParticipantNav from "../participant/ParticipantNav";
import { requireParticipant } from "../participant/requireParticipant";
import RegistrationPanel from "./RegistrationPanel";

export const metadata: Metadata = {
  title: "Event registration | Tech Samprathi 2K27",
};

export default function RegistrationPage() {
  return (
    <Suspense
      fallback={
        <main className="event-loading" role="status">
          Loading registration...
        </main>
      }
    >
      <RegistrationContent />
    </Suspense>
  );
}

async function RegistrationContent() {
  await connection();
  await requireParticipant("/registration");
  const { events, warning } = await getEventCatalogForDisplay();

  let academicCourses: PublicCourse[] = [];
  try {
    academicCourses = await getPublicCourses();
  } catch (error) {
    console.error("Could not load academic courses for registration.", error);
  }

  return (
    <main>
      <section className="event-shell pt-14 sm:pt-20">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
          Participant dashboard
        </p>
        <h1 className="mt-4 text-[clamp(2.5rem,6vw,5rem)] font-black leading-[0.95] tracking-[-0.05em]">
          Event registration.
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[var(--muted)]">
          Pick an event and fill in the common registration form. All events use this same form.
        </p>
        <ParticipantNav active="events" />
      </section>
      <RegistrationPanel
        events={events}
        academicCourses={academicCourses}
        warning={warning}
      />
    </main>
  );
}
