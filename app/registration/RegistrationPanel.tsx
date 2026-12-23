"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import EventRegistrationForm from "./EventRegistrationForm";
import type { EventRegistration, FestEvent } from "../events/data";

const defaultRegistration: EventRegistration = {
  teamFormat: "demo-team",
  fee: "To be announced",
  teamSize: "Format to be confirmed",
};

export default function RegistrationPanel({
  events,
  warning,
}: {
  events: FestEvent[];
  warning: string | null;
}) {
  const requestedSlug = useSearchParams().get("event");
  return (
    <RegistrationSelection
      key={requestedSlug ?? ""}
      events={events}
      warning={warning}
      requestedSlug={requestedSlug}
    />
  );
}

function RegistrationSelection({
  events,
  warning,
  requestedSlug,
}: {
  events: FestEvent[];
  warning: string | null;
  requestedSlug: string | null;
}) {
  const [selectedSlug, setSelectedSlug] = useState(() => {
    if (requestedSlug && events.some((event) => event.slug === requestedSlug)) {
      return requestedSlug;
    }
    return events[0]?.slug ?? "";
  });

  const selectedEvent =
    events.find((event) => event.slug === selectedSlug) ?? events[0];

  if (!selectedEvent) {
    return (
      <section className="event-shell pb-20 sm:pb-28">
        <p className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-lg text-[var(--muted)]">
          Event details will appear here once the organizers publish them.
        </p>
      </section>
    );
  }

  return (
    <>
      <section className="event-shell pb-4 pt-10">
        {warning && (
          <p
            role="status"
            className="mb-5 rounded-2xl border border-[var(--border)] p-4 text-sm text-[var(--muted)]"
          >
            {warning}
          </p>
        )}
        <label className="block max-w-xl text-xs font-bold uppercase tracking-[0.14em] text-[var(--accent)]">
          Choose your event
          <select
            value={selectedSlug}
            onChange={(event) => setSelectedSlug(event.target.value)}
            className="mt-3 block min-h-14 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-base font-semibold normal-case tracking-normal text-[var(--foreground)]"
          >
            {events.map((event) => (
              <option
                key={event.slug}
                value={event.slug}
                className="bg-white text-black"
              >
                {event.title} · {event.category}
              </option>
            ))}
          </select>
        </label>
      </section>

      <EventRegistrationForm
        key={selectedEvent.slug}
        eventTitle={selectedEvent.title}
        eventId={selectedEvent.slug}
        registration={selectedEvent.registration ?? defaultRegistration}
        isOpen={selectedEvent.registrationOpen !== false}
        sectionNumber="01"
        loginNext={`/registration?${new URLSearchParams({ event: selectedEvent.slug }).toString()}`}
      />
    </>
  );
}
