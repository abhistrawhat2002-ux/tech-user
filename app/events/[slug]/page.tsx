import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import EventDetail from "./EventDetail";
import { getEventForDisplay, getPublicEventWinners } from "../public-data";
import type { PublicEventWinner } from "../public-data";
import RegistrationStatusProvider from "../RegistrationStatusProvider";

type EventPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: EventPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { event } = await getEventForDisplay(slug);

  if (!event) {
    return { title: "Event not found | Tech Samprathi 2K27" };
  }

  return {
    title: `${event.title} | Tech Samprathi 2K27`,
    description: event.description,
  };
}

export default function EventPage({ params }: EventPageProps) {
  return (
    <Suspense
      fallback={
        <div className="event-loading" role="status">
          Loading event details...
        </div>
      }
    >
      <EventPageContent params={params} />
    </Suspense>
  );
}

async function EventPageContent({ params }: EventPageProps) {
  await connection();
  const { slug } = await params;
  const { event, warning } = await getEventForDisplay(slug);

  if (!event) {
    notFound();
  }
  let winners: PublicEventWinner[] = [];
  let winnerWarning: string | null = null;
  try {
    winners = await getPublicEventWinners(event.slug);
  } catch (error) {
    console.error("Could not load published event winners.", error);
    winnerWarning = "Published winner results are temporarily unavailable.";
  }

  return (
    <RegistrationStatusProvider>
      <EventDetail
        event={event}
        dataWarning={[warning, winnerWarning].filter(Boolean).join(" ") || null}
        winners={winners}
      />
    </RegistrationStatusProvider>
  );
}
