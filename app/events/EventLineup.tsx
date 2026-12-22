"use client";

import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import {
  LuArrowUpRight,
  LuCalendarDays,
  LuClipboardList,
  LuCreditCard,
  LuSparkles,
  LuTarget,
  LuUsers,
} from "react-icons/lu";
import type { IconType } from "react-icons";
import { eventIcons } from "./event-icons";
import type { EventIconName, EventMetric, FestEvent } from "./data";

const metricIcons: Record<string, IconType> = {
  "TEAM FORMAT": LuUsers,
  "REGISTRATION FEE": LuCreditCard,
  "PARTICIPATION FEE": LuCreditCard,
  PRESENTATION: LuClipboardList,
  ROUNDS: LuClipboardList,
  "ROUND 01": LuClipboardList,
  "EVENT FORMAT": LuSparkles,
  FOCUS: LuTarget,
  SCHEDULE: LuCalendarDays,
  "CORE STORY": LuTarget,
  TOPICS: LuSparkles,
  FORMAT: LuUsers,
};

const cardImages: Record<EventIconName, string> = {
  paper: "/event-heroes/paper-presentation.jpeg",
  champ: "/event-heroes/future-lab.jpeg",
  expo: "/event-heroes/app-expo.jpeg",
  mind: "/event-heroes/quiz.jpeg",
  innovation: "/event-heroes/future-lab.jpeg",
  pitch: "/event-heroes/app-expo.jpeg",
  quiz: "/event-heroes/quiz.jpeg",
  poster: "/event-heroes/paper-presentation.jpeg",
  design: "/event-heroes/app-expo.jpeg",
  ai: "/event-heroes/future-lab.jpeg",
  data: "/event-heroes/future-lab.jpeg",
  cyber: "/event-heroes/quiz.jpeg",
};

type EventLineupProps = {
  events: FestEvent[];
  warning: string | null;
};

const cardVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.48, ease: "easeOut" as const },
  },
  hover: {
    y: -8,
    scale: 1.015,
    transition: { type: "spring" as const, stiffness: 320, damping: 22 },
  },
};

const iconVariants = {
  hover: {
    scale: 1.14,
    rotate: -8,
    transition: { type: "spring" as const, stiffness: 380, damping: 14 },
  },
};

const factVariants = {
  hover: {
    borderColor: "rgb(185 255 102 / 34%)",
    transition: { duration: 0.2 },
  },
};

const arrowVariants = {
  hover: {
    x: 3,
    y: -3,
    transition: { type: "spring" as const, stiffness: 420, damping: 18 },
  },
};

export default function EventLineup({ events, warning }: EventLineupProps) {
  return (
    <section className="events-section" id="events">
      <div className="events-heading">
        <div>
          <div className="section-kicker">
            <span>02</span> FIND YOUR THING
          </div>
          <h2>
            The <span>lineup.</span>
          </h2>
        </div>
        <p>
          Think it. Make it. Play it.
          <br />
          There&apos;s a place for you here.
        </p>
      </div>

      {warning && (
        <p role="status" className="mb-5 rounded-2xl border border-[var(--border)] p-4 text-sm text-[var(--muted)]">
          {warning}
        </p>
      )}

      <div className="event-grid">
        {events.length === 0 ? (
          <p className="col-span-full py-10 text-center text-lg text-[var(--muted)]">
            Event details will appear here once the organizers publish them.
          </p>
        ) : (
          events.map((event, index) => (
            <EventCard
              event={event}
              index={index}
              total={events.length}
              key={event.slug}
            />
          ))
        )}
      </div>
    </section>
  );
}

function EventCard({
  event,
  index,
  total,
}: {
  event: FestEvent;
  index: number;
  total: number;
}) {
  const reduce = useReducedMotion();
  const Icon = eventIcons[event.icon];
  const cardImage = event.heroImage ?? cardImages[event.icon];
  const facts: Pick<EventMetric, "label" | "value">[] = event.content?.metrics.slice(0, 3) ?? [
    { label: "FORMAT", value: event.format },
    { label: "FOCUS", value: event.focus },
  ];

  return (
    <motion.article
      className="event-card"
      variants={reduce ? undefined : cardVariants}
      initial={reduce ? false : "hidden"}
      whileInView={reduce ? undefined : "visible"}
      whileHover={reduce ? undefined : "hover"}
      viewport={{ once: true, amount: 0.18 }}
      transition={reduce ? undefined : { delay: (index % 4) * 0.07 }}
    >
      <div className="event-card-feature">
        <Image
          src={cardImage}
          alt=""
          fill
          unoptimized
          loading={index < 3 ? "eager" : "lazy"}
          sizes="(max-width: 520px) 100vw, (max-width: 800px) 50vw, 33vw"
          className="event-card-cover"
        />
        <div className="event-card-feature-overlay" aria-hidden="true" />
        <div className="event-card-feature-content">
          <div className="event-card-top">
            <span>
              {event.number} / {String(total).padStart(2, "0")}
            </span>
            {event.isDemo && <span className="event-demo-badge">DEMO</span>}
            <motion.span
              className="event-icon"
              variants={reduce ? undefined : iconVariants}
              aria-hidden="true"
            >
              <Icon />
            </motion.span>
          </div>
          <div className="event-card-copy">
            <div className="event-card-meta">
              <span className="event-category">{event.category}</span>
              <span className="event-department" title={`Department: ${event.department}`}>
                {event.department}
              </span>
            </div>
            <h3>{event.title}</h3>
            <p>{event.description}</p>
          </div>
        </div>
      </div>
      <div className="event-card-facts">
        {facts.map((fact) => {
          const FactIcon = metricIcons[fact.label] ?? LuSparkles;

          return (
            <motion.div
              className="event-card-fact"
              variants={reduce ? undefined : factVariants}
              key={fact.label}
            >
              <span className="event-card-fact-icon" aria-hidden="true">
                <FactIcon />
              </span>
              <span className="event-card-fact-copy">
                <span className="event-card-fact-label">{fact.label}</span>
                <strong>{fact.value}</strong>
              </span>
            </motion.div>
          );
        })}
      </div>
      <Link
        className="event-card-details"
        href={`/events/${event.slug}`}
        aria-label={`See details for ${event.title}`}
      >
        <span>See details</span>
        <motion.span
          className="event-card-details-arrow"
          variants={reduce ? undefined : arrowVariants}
          aria-hidden="true"
        >
          <LuArrowUpRight />
        </motion.span>
      </Link>
    </motion.article>
  );
}

