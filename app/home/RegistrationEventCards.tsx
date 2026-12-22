import Link from "next/link";
import {
  LuArrowUpRight,
  LuCalendarDays,
  LuClock,
  LuCreditCard,
  LuMapPin,
  LuUsers,
} from "react-icons/lu";
import { eventIcons } from "../events/event-icons";
import type { FestEvent } from "../events/data";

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

export default function RegistrationEventCards({
  events,
  warning,
}: {
  events: FestEvent[];
  warning: string | null;
}) {
  return (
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
          {events.map((event) => {
            const Icon = eventIcons[event.icon];
            const teamMetric = findMetric(event, "TEAM FORMAT", "FORMAT");
            const feeMetric = findMetric(event, "FEE");
            const scheduleMetric = findMetric(event, "SCHEDULE");

            const teamValue = event.registration?.teamSize ?? teamMetric?.value ?? event.format;
            const teamNote = teamMetric?.description;
            const feeValue = event.registration?.fee ?? feeMetric?.value ?? "To be announced";
            const scheduleValue = scheduleMetric?.value ?? event.bring;
            const scheduleNote = scheduleMetric?.description;
            const deadline = event.registration?.registrationDeadline
              ? formatDeadline(event.registration.registrationDeadline)
              : null;
            const remaining = event.registration?.registrationsRemaining;

            return (
              <article
                key={event.slug}
                className="flex h-full flex-col rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 transition-colors hover:border-[var(--accent)] sm:p-7"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--accent)]">
                      {event.category}
                    </p>
                    <h3 className="mt-3 text-2xl font-bold leading-tight">{event.title}</h3>
                  </div>
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-[var(--border)] text-[var(--accent)]">
                    <Icon aria-hidden="true" className="size-6" />
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                  {event.description}
                </p>

                <dl className="mt-5 grid gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-4 text-sm">
                  <div className="flex items-start gap-3">
                    <LuCalendarDays aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[var(--accent)]" />
                    <div className="min-w-0">
                      <dt className="font-semibold">Schedule</dt>
                      <dd className="mt-0.5 text-[var(--muted)]">{scheduleValue}</dd>
                      {scheduleNote && scheduleNote !== scheduleValue && (
                        <dd className="mt-1 flex items-start gap-1.5 text-xs text-[var(--muted)]">
                          <LuMapPin aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-[var(--accent)]" />
                          <span>{scheduleNote}</span>
                        </dd>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <LuUsers aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[var(--accent)]" />
                    <div className="min-w-0">
                      <dt className="font-semibold">Team</dt>
                      <dd className="mt-0.5 text-[var(--muted)]">{teamValue}</dd>
                      {teamNote && teamNote !== teamValue && (
                        <dd className="mt-0.5 text-xs text-[var(--muted)]">{teamNote}</dd>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <LuCreditCard aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[var(--accent)]" />
                    <div className="min-w-0">
                      <dt className="font-semibold">Fee</dt>
                      <dd className="mt-0.5 font-semibold text-[var(--foreground)]">{feeValue}</dd>
                    </div>
                  </div>

                  {(deadline || typeof remaining === "number") && (
                    <div className="flex items-start gap-3">
                      <LuClock aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[var(--accent)]" />
                      <div className="min-w-0">
                        <dt className="font-semibold">Registration</dt>
                        {deadline && (
                          <dd className="mt-0.5 text-[var(--muted)]">Closes {deadline} IST</dd>
                        )}
                        {typeof remaining === "number" && (
                          <dd className="mt-0.5 text-[var(--muted)]">
                            {remaining > 0 ? `${remaining} spots left` : "No spots left"}
                          </dd>
                        )}
                      </div>
                    </div>
                  )}
                </dl>

                <div className="mt-6 flex flex-wrap items-center gap-4 pt-1">
                  <Link
                    href={`/registration?event=${event.slug}`}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 font-bold text-[var(--button-foreground)] transition-opacity hover:opacity-90"
                  >
                    Register
                    <LuArrowUpRight aria-hidden="true" className="size-4" />
                  </Link>
                  <Link
                    href={`/events/${event.slug}`}
                    className="font-semibold underline underline-offset-4"
                  >
                    Full event page
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
