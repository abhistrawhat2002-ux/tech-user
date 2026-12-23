import Link from "next/link";
import {
  LuArrowUpRight,
  LuCalendarDays,
  LuClock,
  LuMapPin,
  LuUsers,
} from "react-icons/lu";
import { eventIcons } from "../events/event-icons";
import type { FestEvent } from "../events/data";
import RegistrationAction from "../events/RegistrationAction";
import RegistrationStatusProvider from "../events/RegistrationStatusProvider";

function formatDeadline(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function findMetric(event: FestEvent, ...labels: string[]) {
  return event.content?.metrics.find((metric) =>
    labels.some((label) => metric.label.toUpperCase().includes(label)),
  );
}

function EventPass({ event }: { event: FestEvent }) {
  const Icon = eventIcons[event.icon];
  const teamMetric = findMetric(event, "TEAM FORMAT", "FORMAT");
  const feeMetric = findMetric(event, "FEE");
  const scheduleMetric = findMetric(event, "SCHEDULE");

  const teamValue = event.registration?.teamSize ?? teamMetric?.value ?? event.format;
  const teamNote = teamMetric?.description;
  const feeValue = event.registration?.fee ?? feeMetric?.value ?? "To be announced";
  const scheduleValue = scheduleMetric?.value ?? event.bring;
  const scheduleNote = scheduleMetric?.description;

  const rawDeadline = event.registration?.registrationDeadline;
  const deadline = rawDeadline ? formatDeadline(rawDeadline) : null;
  const remaining = event.registration?.registrationsRemaining;

  const isFull = typeof remaining === "number" && remaining <= 0;
  const isClosed =
    event.registrationOpen === false ||
    (deadline !== null && new Date(rawDeadline!).getTime() < new Date().getTime());
  const unavailable = isFull ? "Sold out" : isClosed ? "Registration closed" : null;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--accent)]">
      <div className="flex-1 p-6 sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[var(--accent)] text-[var(--button-foreground)]">
            <Icon aria-hidden="true" className="size-6" />
          </span>
          <span className="rounded-full border border-[var(--border)] px-3 py-1 text-xs font-semibold text-[var(--muted)]">
            {event.category}
          </span>
        </div>

        <h3 className="mt-5 text-3xl font-black leading-[1.05] tracking-[-0.03em]">
          {event.title}
        </h3>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[var(--muted)]">
          {event.description}
        </p>

        <ul className="mt-6 space-y-3 text-sm">
          <li className="flex gap-3">
            <LuCalendarDays aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[var(--accent)]" />
            <span className="font-semibold">
              <span className="sr-only">Schedule: </span>
              {scheduleValue}
            </span>
          </li>
          {scheduleNote && scheduleNote !== scheduleValue && (
            <li className="flex gap-3">
              <LuMapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[var(--accent)]" />
              <span className="text-[var(--muted)]">{scheduleNote}</span>
            </li>
          )}
          <li className="flex gap-3">
            <LuUsers aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[var(--accent)]" />
            <span>
              <span className="sr-only">Team: </span>
              <span className="font-semibold">{teamValue}</span>
              {teamNote && teamNote !== teamValue && (
                <span className="block text-xs text-[var(--muted)]">{teamNote}</span>
              )}
            </span>
          </li>
          {deadline && (
            <li className="flex gap-3">
              <LuClock aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[var(--accent)]" />
              <span className="text-[var(--muted)]">
                {isClosed ? "Closed" : "Closes"} {deadline} IST
              </span>
            </li>
          )}
        </ul>
      </div>

      {/* Tear line: splits the card into pass and stub */}
      <div aria-hidden="true" className="relative h-6">
        <span className="absolute -left-3 top-0 size-6 rounded-full border border-[var(--border)] bg-[var(--background)]" />
        <span className="absolute inset-x-6 top-1/2 border-t-2 border-dashed border-[var(--border)]" />
        <span className="absolute -right-3 top-0 size-6 rounded-full border border-[var(--border)] bg-[var(--background)]" />
      </div>

      <div className="bg-[var(--surface-soft)] p-6 pt-4 sm:px-7">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-[var(--muted)]">Entry fee</p>
            <p className="text-2xl font-black tracking-tight">{feeValue}</p>
          </div>
          {typeof remaining === "number" && remaining > 0 && !isClosed && (
            <p className="shrink-0 text-sm font-semibold text-[var(--accent)]">
              {remaining} {remaining === 1 ? "spot" : "spots"} left
            </p>
          )}
        </div>

        <div className="mt-4 flex items-center gap-3">
          <RegistrationAction
            eventId={event.slug}
            eventTitle={event.title}
            registerLabel="Register"
            ariaLabel={`Register for ${event.title}`}
            isOpen={!unavailable}
            unavailableLabel={unavailable ?? "Registration closed"}
            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-[var(--accent)] px-5 font-bold text-[var(--button-foreground)] transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            registeredClassName="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 text-lg font-black text-[var(--button-foreground)] sm:text-xl"
            closedClassName="inline-flex min-h-12 flex-1 items-center justify-center rounded-full border border-[var(--border)] px-5 font-bold text-[var(--muted)]"
          />
          <Link
            href={`/events/${event.slug}`}
            aria-label={`View details for ${event.title}`}
            className="inline-flex min-h-12 items-center gap-1.5 rounded-full border border-[var(--border)] px-5 font-semibold transition-colors hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Details
            <LuArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function RegistrationEventCards({
  events,
  warning,
}: {
  events: FestEvent[];
  warning: string | null;
}) {
  return (
    <RegistrationStatusProvider>
      <section className="event-shell pb-20 sm:pb-28" aria-labelledby="available-events">
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
          Find your event
        </p>
        <h2
          id="available-events"
          className="mt-3 text-3xl font-black tracking-[-0.04em] sm:text-5xl"
        >
          Registrations
        </h2>
      </div>

      {warning && (
        <p role="status" className="mb-5 rounded-2xl border border-[var(--border)] p-4 text-sm text-[var(--muted)]">
          {warning}
        </p>
      )}

      {events.length === 0 ? (
        <p className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-lg text-[var(--muted)]">
          Event details will appear here once the organizers publish them.
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {events.map((event) => (
            <EventPass key={event.slug} event={event} />
          ))}
        </div>
      )}
      </section>
    </RegistrationStatusProvider>
  );
}