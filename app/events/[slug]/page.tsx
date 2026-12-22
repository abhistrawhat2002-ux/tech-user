import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import EventDetail from "./EventDetail";
import { getEventForDisplay } from "../public-data";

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

  return <EventDetail event={event} dataWarning={warning} />;
}
