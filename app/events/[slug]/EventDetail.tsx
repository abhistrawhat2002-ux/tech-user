"use client";

import Link from "next/link";
import Image from "next/image";
import { MotionConfig, motion } from "framer-motion";
import {
  LuArrowRight,
  LuBrainCircuit,
  LuBug,
  LuCalendarDays,
  LuCheck,
  LuClipboardList,
  LuCodeXml,
  LuCreditCard,
  LuFileText,
  LuInfo,
  LuLightbulb,
  LuMessageSquare,
  LuPresentation,
  LuShieldCheck,
  LuSparkles,
  LuTarget,
  LuTerminal,
  LuTimer,
  LuTrophy,
  LuUsers,
} from "react-icons/lu";
import type { IconType } from "react-icons";
import { eventIcons } from "../event-icons";
import type { EventInfoIconName, FestEvent } from "../data";
import type { PublicEventWinner } from "../public-data";
import EventStepNav, { type PageSection } from "./EventStepNav";
import RegistrationAction from "../RegistrationAction";

const informationIcons: Record<EventInfoIconName, IconType> = {
  calendar: LuCalendarDays,
  document: LuFileText,
  presentation: LuPresentation,
  code: LuCodeXml,
  debug: LuBug,
  terminal: LuTerminal,
  trophy: LuTrophy,
  brain: LuBrainCircuit,
  timer: LuTimer,
  shield: LuShieldCheck,
  target: LuTarget,
  idea: LuLightbulb,
  checklist: LuClipboardList,
  info: LuInfo,
  people: LuUsers,
};

const metricIcons: Record<string, IconType> = {
  "TEAM FORMAT": LuUsers,
  "REGISTRATION FEE": LuCreditCard,
  "PARTICIPATION FEE": LuCreditCard,
  PRESENTATION: LuPresentation,
  ROUNDS: LuClipboardList,
  "ROUND 01": LuBrainCircuit,
  "EVENT FORMAT": LuInfo,
  FOCUS: LuTarget,
  SCHEDULE: LuCalendarDays,
  "CORE STORY": LuLightbulb,
  TOPICS: LuCodeXml,
  FORMAT: LuUsers,
};

const sectionTips: Record<EventInfoIconName, string> = {
  calendar:
    "Mark every date on your calendar and submit early to avoid last-minute stress.",
  document:
    "Read the submission rules once more before you upload your file.",
  presentation:
    "Rehearse your talk with a timer so the main message lands clearly.",
  code: "Comment your code and test edge cases before you present it.",
  debug:
    "Read error messages from top to bottom. The first error often causes the rest.",
  terminal: "Keep your project files in one folder and name them clearly.",
  trophy: "Save your certificate and share your work after the event.",
  brain: "Divide topics with your team and review weak areas first.",
  timer: "Practice quick answers. Keep a steady pace in timed rounds.",
  shield:
    "Follow the fair-play rules. Ask the organizers if you are unsure.",
  target: "State the problem in one sentence. A clear goal wins attention.",
  idea: "Explain the value to the user, not only the features of your idea.",
  checklist: "Use a checklist and tick each item before the event day.",
  info: "Confirm the official details with the organizers before you pay or travel.",
  people: "Agree on roles early. A calm team makes faster decisions.",
};

const gains: { icon: IconType; title: string; text: string }[] = [
  {
    icon: LuUsers,
    title: "Meet your people",
    text: "Work with students who share your interests. Team rounds make it easy to start a conversation.",
  },
  {
    icon: LuLightbulb,
    title: "Learn by doing",
    text: "Each event asks you to build, solve, or explain. You leave with practice, not only notes.",
  },
  {
    icon: LuMessageSquare,
    title: "Get real feedback",
    text: "Judges and peers ask questions about your work. Use their feedback to make your next version better.",
  },
  {
    icon: LuTrophy,
    title: "Show your work",
    text: "Present your idea in front of a live audience and take pride in what you made.",
  },
];

const factsIcons = {
  format: LuInfo,
  focus: LuTarget,
  bring: LuLightbulb,
};

const reveal = (delay = 0, amount = 0.2) => ({
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount },
  transition: { duration: 0.5, delay, ease: "easeOut" as const },
});

export default function EventDetail({
  event,
  dataWarning,
  winners,
}: {
  event: FestEvent;
  dataWarning: string | null;
  winners: PublicEventWinner[];
}) {
  const Icon = eventIcons[event.icon];
  const registrationAction = event.registration?.teamFormat === "individual"
      ? "Register as a participant"
      : "Register your team";
  const registrationFee =
    event.registration === undefined
      ? ""
      : typeof event.registration.paymentAmount === "number"
        ? event.registration.paymentAmount === 0
          ? "Free"
          : `₹${event.registration.paymentAmount.toLocaleString("en-IN")}`
        : event.registration.fee;
  const registrationFeeContext =
    event.registration?.paymentAmount === undefined
      ? "Fee details from the event organizers"
      : event.registration.paymentAmount === 0
        ? "No payment required"
        : `Per ${event.registration.teamFormat === "individual" ? "participant" : "team"}`;
  const highlights = event.content?.metrics ?? [
    { label: "FORMAT", value: event.format, description: event.focus },
    { label: "THE FOCUS", value: event.focus, description: event.bring },
    { label: "COME READY WITH", value: event.bring, description: event.format },
  ];
  const facts = [
    { icon: factsIcons.format, label: "Format", value: event.format },
    { icon: factsIcons.focus, label: "Focus", value: event.focus },
    { icon: factsIcons.bring, label: "Bring", value: event.bring },
  ];

  // Every block on this page, in reading order. The help panel lists these
  // and the down arrow jump to the next one.
  const pageSections: PageSection[] = [
    { id: "top", label: `${event.title} overview` },
    { id: "facts", label: "Event snapshot" },
    ...(event.content
      ? [
          { id: "overview", label: "About the event" },
          ...event.content.sections.map((section, index) => ({
            id: `step-${index + 1}`,
            label: section.title,
          })),
          { id: "gains", label: "What you take home" },
        ]
      : []),
    ...(event.registration
      ? [{ id: "registration", label: "How to register" }]
      : []),
    ...(winners.length > 0
      ? [{ id: "results", label: "Event winners" }]
      : []),
    { id: "closing", label: "Explore more events" },
  ].map((section, index) => ({
    ...section,
    number: String(index + 1).padStart(2, "0"),
  }));

  const sectionNumber = (id: string) =>
    pageSections.find((section) => section.id === id)?.number ?? "";

  return (
    <MotionConfig reducedMotion="user">
      <main className="event-detail-page">
        {dataWarning && (
          <div role="status" className="event-shell py-4 text-sm text-[var(--muted)]">
            {dataWarning}
          </div>
        )}
        {/* 1. Hero */}
        <section
          id="top"
          className={`event-hero relative isolate flex min-h-[60vh] scroll-mt-24 items-center overflow-hidden pb-14 pt-24 sm:pb-16 sm:pt-28 ${event.heroImage ? "has-image" : ""}`}
        >
          {event.heroImage && (
            <Image
              src={event.heroImage}
              alt=""
              fill
              unoptimized
              sizes="100vw"
              preload
              className="event-hero-image"
            />
          )}
          <div
            className={`event-hero-overlay ${event.heroImage ? "has-image" : ""}`}
            aria-hidden="true"
          />
          <div className="event-shell relative z-10">
            <div className="grid items-end gap-10 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,0.85fr)] lg:gap-16">
              <motion.div
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: "easeOut" }}
              >
                <div className="section-kicker justify-start">
                  <span>{sectionNumber("top")}</span> {event.category} · {event.department}
                  {event.isDemo && (
                    <span className="event-demo-badge">DEMO DETAILS</span>
                  )}
                </div>
                <div className="mt-6 flex items-center gap-4">
                  <span
                    className="event-hero-icon grid size-14 place-items-center rounded-full border border-[rgb(185_255_102/45%)] bg-[rgb(185_255_102/8%)] text-[var(--accent)] shadow-[0_0_34px_rgb(185_255_102/22%)] sm:size-16"
                    aria-hidden="true"
                  >
                    <Icon className="size-7 sm:size-8" />
                  </span>
                </div>
                <h1 className="mt-4 break-words text-[clamp(1.9rem,3.8vw,3.25rem)] font-bold leading-[1] tracking-[-0.045em]">
                  {event.title}
                  <span className="text-[var(--accent)]">.</span>
                </h1>
              </motion.div>

              <motion.div
                className="lg:pb-3"
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.12, ease: "easeOut" }}
              >
                <p className="text-lg leading-relaxed text-[var(--muted)] sm:text-xl">
                  {event.description}
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
                  {event.registration ? (
                    <RegistrationAction
                      eventId={event.slug}
                      eventTitle={event.title}
                      registerLabel={registrationAction}
                      ariaLabel={`Register for ${event.title}`}
                      isOpen={event.registrationOpen !== false}
                      unavailableLabel="Registration closed"
                      className="inline-flex min-h-14 items-center gap-3 rounded-full bg-[var(--accent)] px-6 text-base font-bold text-[var(--button-foreground)] shadow-[0_0_28px_rgb(185_255_102/38%)] transition-transform duration-200 hover:-translate-y-0.5 sm:px-7 sm:text-lg"
                      registeredClassName="inline-flex min-h-14 items-center gap-3 rounded-full bg-[var(--accent)] px-6 text-xl font-black text-[var(--button-foreground)] shadow-[0_0_28px_rgb(185_255_102/38%)] sm:px-7 sm:text-2xl"
                      closedClassName="inline-flex min-h-12 items-center rounded-full border border-dashed border-[rgb(185_255_102/45%)] px-6 text-sm font-semibold text-[var(--accent)]"
                    />
                  ) : (
                    <span className="inline-flex min-h-12 items-center rounded-full border border-dashed border-[rgb(185_255_102/45%)] px-6 text-sm font-semibold text-[var(--accent)]">
                      Registration opens after official details are confirmed
                    </span>
                  )}
                  <Link
                    href="/#events"
                    className="inline-flex items-center gap-2 text-base font-semibold text-[var(--foreground)] underline decoration-[var(--accent)] decoration-2 underline-offset-[6px] transition-colors hover:text-[var(--accent)]"
                  >
                    See all events
                    <LuArrowRight aria-hidden="true" className="size-5" />
                  </Link>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* 2. Event facts strip */}
        <section
          id="facts"
          className="scroll-mt-24 border-y border-[var(--border)] bg-[var(--surface)]"
        >
          <div className="event-shell">
            <p className="section-kicker justify-start pt-8">
              <span>{sectionNumber("facts")}</span> EVENT SNAPSHOT
            </p>
            <motion.div
              className="grid divide-y divide-[var(--border)] lg:grid-cols-3 lg:divide-x lg:divide-y-0"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              variants={{
                hidden: {},
                visible: { transition: { staggerChildren: 0.1 } },
              }}
            >
              {facts.map((fact) => {
                const FactIcon = fact.icon;

                return (
                  <motion.div
                    key={fact.label}
                    className="py-8 lg:px-10 lg:py-12 lg:first:pl-0 lg:last:pr-0"
                    variants={{
                      hidden: { opacity: 0, y: 16 },
                      visible: { opacity: 1, y: 0 },
                    }}
                    transition={{ duration: 0.45, ease: "easeOut" }}
                  >
                    <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
                      <FactIcon aria-hidden="true" className="size-4" />
                      {fact.label}
                    </span>
                    <p className="mt-4 text-xl font-semibold leading-snug tracking-[-0.02em] sm:text-2xl">
                      {fact.value}
                    </p>
                  </motion.div>
                );
              })}
            </motion.div>
          </div>
        </section>

        {event.content && (
          <>
            {/* Overview */}
            <section
              id="overview"
              className="scroll-mt-24 border-b border-[var(--border)]"
            >
              <div className="event-shell py-20 sm:py-28">
                <motion.div {...reveal(0)}>
                  <div className="section-kicker justify-start">
                    <span>{sectionNumber("overview")}</span> {event.category}
                  </div>
                  <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-end lg:gap-16">
                    <h2 className="text-[clamp(1.5rem,3vw,2.75rem)] font-semibold leading-[1.04] tracking-[-0.04em]">
                      {event.content.overviewTitle}
                    </h2>
                    <p className="text-base leading-relaxed text-[var(--muted)] sm:text-lg">
                      {event.content.overview}
                    </p>
                  </div>
                </motion.div>

                <motion.div
                  className="mt-14 grid divide-y divide-[var(--border)] border-t border-[var(--border)] sm:grid-cols-3 sm:divide-x sm:divide-y-0"
                  {...reveal(0.08)}
                >
                  {highlights.map((highlight) => {
                    const MetricIcon =
                      metricIcons[highlight.label] ?? LuSparkles;

                    return (
                      <div
                        key={highlight.label}
                        className="py-6 sm:px-8 sm:first:pl-0 sm:last:pr-0"
                      >
                        <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent)]">
                          <MetricIcon aria-hidden="true" className="size-4" />
                          {highlight.label}
                        </span>
                        <p className="mt-3 text-2xl font-bold tracking-[-0.03em]">
                          {highlight.value}
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                          {highlight.description}
                        </p>
                      </div>
                    );
                  })}
                </motion.div>
              </div>
            </section>

            {/* 3. Rounds: editorial sticky layout */}
            {event.content.sections.map((section, index) => {
              const InformationIcon = informationIcons[section.icon];
              const tip = sectionTips[section.icon];
              const tone = index % 2 === 0 ? "surface" : "plain";

              return (
                <motion.section
                  key={section.title}
                  id={`step-${index + 1}`}
                  className={`scroll-mt-24 border-b border-[var(--border)] ${
                    tone === "surface" ? "bg-[var(--surface)]" : ""
                  }`}
                  {...reveal(0.04, 0.12)}
                >
                  <div className="event-shell py-16 sm:py-24">
                    <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)] lg:gap-16">
                      <div className="lg:sticky lg:top-28 lg:self-start">
                        <div className="flex items-end gap-4">
                          <span
                            className="text-[clamp(2.25rem,4.5vw,3.5rem)] font-extrabold leading-[0.86] tracking-[-0.05em] text-[var(--accent)]"
                            aria-hidden="true"
                          >
                            {sectionNumber(`step-${index + 1}`)}
                          </span>
                          <span
                            className="mb-1 grid size-11 place-items-center rounded-xl border border-[rgb(185_255_102/30%)] bg-[rgb(185_255_102/8%)] text-[var(--accent)]"
                            aria-hidden="true"
                          >
                            <InformationIcon className="size-5" />
                          </span>
                        </div>
                        <span className="mt-8 block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
                          {section.label}
                        </span>
                        <h2 className="mt-3 text-[clamp(1.5rem,2.8vw,2.5rem)] font-semibold leading-[1.05] tracking-[-0.04em]">
                          {section.title}
                        </h2>
                        {section.description && (
                          <p className="mt-5 max-w-md text-base leading-relaxed text-[var(--muted)]">
                            {section.description}
                          </p>
                        )}
                      </div>

                      <div>
                        <ul className="border-t border-[var(--border)]">
                          {section.items.map((item, itemIndex) => (
                            <motion.li
                              key={item}
                              className="group grid grid-cols-[auto_minmax(0,1fr)] items-start gap-4 border-b border-[var(--border)] py-6 transition-colors duration-200 hover:bg-[rgb(185_255_102/4%)] sm:gap-6 sm:py-7"
                              initial={{ opacity: 0, y: 14 }}
                              whileInView={{ opacity: 1, y: 0 }}
                              viewport={{ once: true, amount: 0.4 }}
                              transition={{
                                duration: 0.4,
                                delay: itemIndex * 0.05,
                                ease: "easeOut",
                              }}
                            >
                              <span
                                className="mt-1.5 grid size-6 shrink-0 place-items-center rounded-full border border-[rgb(185_255_102/30%)] text-[var(--accent)] transition-colors duration-200 group-hover:bg-[var(--accent)] group-hover:text-[#101408]"
                                aria-hidden="true"
                              >
                                <LuCheck className="size-3.5" />
                              </span>
                              <span className="text-lg leading-snug tracking-[-0.01em] sm:text-2xl">
                                {item}
                              </span>
                            </motion.li>
                          ))}
                        </ul>

                        <p className="mt-6 flex items-start gap-3 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
                          <span
                            className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-[rgb(185_255_102/12%)] text-[var(--accent)]"
                            aria-hidden="true"
                          >
                            <LuLightbulb className="size-4" />
                          </span>
                          <span>
                            <strong className="mr-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent)]">
                              Quick tip
                            </strong>
                            {tip}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.section>
              );
            })}

            {/* Gains */}
            <section
              id="gains"
              className="scroll-mt-24 border-b border-[var(--border)]"
            >
              <div className="event-shell py-20 sm:py-28">
                <motion.div {...reveal(0)}>
                  <div className="section-kicker justify-start">
                    <span>{sectionNumber("gains")}</span> WHY JOIN · MORE THAN A CONTEST
                  </div>
                  <h2 className="mt-6 text-[clamp(1.5rem,3vw,2.75rem)] font-semibold leading-[1.04] tracking-[-0.04em]">
                    What you <span className="text-[var(--accent)]">take home.</span>
                  </h2>
                </motion.div>
                <div className="mt-14 grid gap-y-10 md:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-[var(--border)]">
                  {gains.map((gain, index) => {
                    const GainIcon = gain.icon;

                    return (
                      <motion.article
                        key={gain.title}
                        className="lg:px-8 lg:first:pl-0 lg:last:pr-0"
                        initial={{ opacity: 0, y: 18 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.25 }}
                        transition={{
                          duration: 0.45,
                          delay: index * 0.07,
                          ease: "easeOut",
                        }}
                      >
                        <span
                          className="grid size-11 place-items-center rounded-xl border border-[rgb(185_255_102/30%)] bg-[rgb(185_255_102/8%)] text-[var(--accent)]"
                          aria-hidden="true"
                        >
                          <GainIcon className="size-5" />
                        </span>
                        <h3 className="mt-5 text-xl font-semibold tracking-[-0.02em]">
                          {gain.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
                          {gain.text}
                        </p>
                      </motion.article>
                    );
                  })}
                </div>
              </div>
            </section>
          </>
        )}

        {event.registration && (
          <section
            id="registration"
            className="scroll-mt-24 border-b border-[var(--border)] bg-[var(--surface)]"
          >
            <div className="event-shell py-12 sm:py-16 lg:py-24">
              <div className="grid items-start gap-6 sm:gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-center lg:gap-16">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
                    {sectionNumber("registration")} · Registration · {event.title}
                  </p>
                  <h2 className="mt-4 text-[clamp(1.5rem,2.8vw,2.5rem)] font-semibold leading-[1.05] tracking-[-0.04em]">
                    Registration details.
                  </h2>
                  <p className="mt-5 max-w-xl text-lg leading-relaxed text-[var(--muted)]">
                    Sign in to complete your registration. {event.registration.teamSize}.
                    {event.registration.registrationDeadline &&
                      ` Registration closes on ${new Date(event.registration.registrationDeadline).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.`}
                  </p>
                </div>
                <div className="flex min-w-0 flex-col items-stretch gap-5">
                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-5 sm:p-6">
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--muted)]">
                      Registration fee
                    </p>
                    <p className="mt-2 break-words text-4xl font-extrabold leading-tight tracking-tight text-[var(--foreground)] sm:text-5xl">
                      {registrationFee}
                    </p>
                    <p className="mt-2 text-sm text-[var(--muted)]">{registrationFeeContext}</p>
                  </div>
                  <RegistrationAction
                    eventId={event.slug}
                    eventTitle={event.title}
                    registerLabel={registrationAction}
                    ariaLabel={`Register for ${event.title}`}
                    isOpen={event.registrationOpen !== false}
                    unavailableLabel="Registration closed"
                    className="inline-flex min-h-14 items-center justify-center gap-3 rounded-xl bg-[var(--accent)] px-6 text-base font-bold text-[var(--button-foreground)] shadow-[0_0_28px_rgb(185_255_102/24%)] transition-transform duration-200 hover:-translate-y-0.5 sm:w-fit sm:rounded-full sm:px-7"
                    registeredClassName="inline-flex min-h-14 items-center justify-center gap-3 rounded-xl bg-[var(--accent)] px-6 text-xl font-black text-[var(--button-foreground)] shadow-[0_0_28px_rgb(185_255_102/24%)] sm:w-fit sm:rounded-full sm:px-7 sm:text-2xl"
                    closedClassName="inline-flex min-h-12 items-center rounded-full border border-dashed border-[rgb(185_255_102/45%)] px-6 text-sm font-semibold text-[var(--accent)]"
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {winners.length > 0 && (
          <section id="results" className="scroll-mt-24 border-b border-[var(--border)]">
            <div className="event-shell py-16 sm:py-24">
              <p className="section-kicker justify-start">
                <span>{sectionNumber("results")}</span> OFFICIAL EVENT RESULTS
              </p>
              <h2 className="mt-5 text-[clamp(1.75rem,3.5vw,3.25rem)] font-semibold leading-[1] tracking-[-0.045em]">
                Meet the <span className="text-[var(--accent)]">winners.</span>
              </h2>
              <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {winners.map((winner) => (
                  <article
                    key={winner.id}
                    className="flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
                  >
                    <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[rgb(185_255_102/12%)] text-lg font-black text-[var(--accent)]">
                      {winner.position}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--muted)]">
                        {winner.awardTitle ?? `Place ${winner.position}`}
                      </p>
                      <h3 className="mt-1 truncate text-lg font-semibold">{winner.participantName}</h3>
                      {winner.teamName && (
                        <p className="mt-1 truncate text-sm text-[var(--muted)]">{winner.teamName}</p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 4. Closing lime band */}
        <section id="closing" className="scroll-mt-24 bg-[#b9ff66] text-[#101408]">
          <div className="event-shell py-20 sm:py-28">
            <motion.div
              className="grid items-end gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] lg:gap-16"
              {...reveal(0, 0.15)}
            >
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#101408]/70">
                  {sectionNumber("closing")} · {event.category}
                </span>
                <h2 className="mt-5 text-[clamp(1.75rem,3.5vw,3.25rem)] font-bold leading-[1] tracking-[-0.045em]">
                  {event.registration
                    ? event.registrationOpen === false
                      ? "Registration is closed"
                      : "Ready to take part"
                    : "Official details are coming soon"}
                  <span>.</span>
                </h2>
              </div>

              <div className="flex flex-col items-start gap-5 lg:items-end">
                {event.registration ? (
                  <RegistrationAction
                    eventId={event.slug}
                    eventTitle={event.title}
                    registerLabel={registrationAction}
                    ariaLabel={`Register for ${event.title}`}
                    isOpen={event.registrationOpen !== false}
                    unavailableLabel="Registration closed"
                    className="inline-flex min-h-14 items-center gap-3 rounded-full bg-[#101408] px-7 text-base font-bold text-[#b9ff66] transition-transform duration-200 hover:-translate-y-0.5"
                    registeredClassName="inline-flex min-h-14 items-center gap-3 rounded-full bg-[#101408] px-7 text-xl font-black text-[#b9ff66] sm:text-2xl"
                    closedClassName="inline-flex min-h-12 items-center rounded-full border-2 border-dashed border-[#101408]/50 px-6 text-sm font-bold"
                  />
                ) : (
                  <span className="inline-flex min-h-12 items-center rounded-full border-2 border-dashed border-[#101408]/50 px-6 text-sm font-bold">
                    Registration opens after official details are confirmed
                  </span>
                )}
                <Link
                  href="/#events"
                  className="inline-flex items-center gap-2 text-base font-bold underline decoration-2 underline-offset-[6px] transition-opacity hover:opacity-70"
                >
                  View other events
                  <LuArrowRight aria-hidden="true" className="size-5" />
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Full-width footer */}
        <footer className="border-t border-[var(--border)] bg-[var(--background)] text-[var(--muted)]">
          <div className="event-shell flex min-h-[84px] flex-wrap items-center justify-between gap-4 py-5 text-[11px] uppercase tracking-[0.12em]">
            <span>TECH SAMPRATHI 2K27</span>
            <span className="flex items-center gap-6">
              <Link
                href="/#home"
                className="transition-colors hover:text-[var(--accent)]"
              >
                NNRG · CSE
              </Link>
              <Link
                href="#"
                className="transition-colors hover:text-[var(--accent)]"
              >
                Back to top ↑
              </Link>
            </span>
          </div>
        </footer>

        <EventStepNav sections={pageSections} />
      </main>
    </MotionConfig>
  );
}
