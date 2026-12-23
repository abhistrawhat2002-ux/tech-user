import type {
  EventContent,
  EventDisplayDetails,
  EventIconName,
  EventInfoIconName,
  EventInfoSection,
  FestEvent,
} from "./data"
import { createClient } from "@supabase/supabase-js"
import { getStarterEventBySlug, starterEventCatalog } from "./starter-catalog"

export type PublicTeamFormat =
  | "individual"
  | "up-to-two"
  | "exactly-two"
  | "two-or-three"
  | "demo-team"

export type PublicEvent = {
  id: string
  title: string
  category: string
  departmentName: string
  description: string
  fee: number
  eventDate: string
  venue: string
  capacity: number
  registrationDeadline: string
  posterUrl: string | null
  teamFormat: PublicTeamFormat
  displayDetails: EventDisplayDetails | null
  status: "published" | "closed" | "completed"
  registrationCount: number
}

export type PublicEventWinner = {
  id: string
  participantName: string
  teamName: string | null
  position: number
  awardTitle: string | null
}

type PublicEventRow = {
  id: string
  title: string
  category: string
  department_name: string
  description: string
  fee: number | string
  event_date: string
  venue: string
  capacity: number
  registration_deadline: string
  poster_url: string | null
  team_format: PublicTeamFormat
  display_details: unknown
  status: PublicEvent["status"]
  registration_count: number
}

const eventInfoIcons = new Set<EventInfoIconName>([
  "calendar", "document", "presentation", "code", "debug", "terminal",
  "trophy", "brain", "timer", "shield", "target", "idea", "checklist",
  "info", "people",
])

function normalizeDisplayDetails(value: unknown): EventDisplayDetails | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const details = value as Record<string, unknown>
  const focus = details.focus
  const bring = details.bring
  const overviewTitle = details.overviewTitle
  const overview = details.overview
  const sections = details.sections
  if (
    typeof focus !== "string" ||
    typeof bring !== "string" ||
    typeof overviewTitle !== "string" ||
    typeof overview !== "string" ||
    !Array.isArray(sections)
  ) {
    return null
  }

  const normalizedSections: EventInfoSection[] = []
  for (const section of sections) {
    if (!section || typeof section !== "object" || Array.isArray(section)) return null
    const item = section as Record<string, unknown>
    const { icon, label, title, description, items } = item
    if (
      typeof icon !== "string" || !eventInfoIcons.has(icon as EventInfoIconName) ||
      typeof label !== "string" || typeof title !== "string" ||
      (description !== undefined && typeof description !== "string") ||
      !Array.isArray(items) || !items.every((bullet) => typeof bullet === "string")
    ) {
      return null
    }
    normalizedSections.push({
      icon: icon as EventInfoIconName,
      label,
      title,
      ...(typeof description === "string" ? { description } : {}),
      items,
    })
  }

  return { focus, bring, overviewTitle, overview, sections: normalizedSections }
}

function publicSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error(
      "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to connect this app to Supabase."
    )
  }

  return createClient(supabaseUrl, supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export async function getPublicEvents() {
  const { data, error } = await publicSupabaseClient().rpc("get_public_event_catalog")
  if (error) throw new Error(`Could not load public events from Supabase: ${error.message}`)

  return ((data ?? []) as PublicEventRow[]).map((event) => ({
    id: event.id,
    title: event.title,
    category: event.category,
    departmentName: event.department_name,
    description: event.description,
    fee: Number(event.fee),
    eventDate: event.event_date,
    venue: event.venue,
    capacity: event.capacity,
    registrationDeadline: event.registration_deadline,
    posterUrl: event.poster_url,
    teamFormat: event.team_format,
    displayDetails: normalizeDisplayDetails(event.display_details),
    status: event.status,
    registrationCount: Number(event.registration_count),
  }))
}

export async function getPublicEvent(eventId: string) {
  const events = await getPublicEvents()
  return events.find((event) => event.id === eventId) ?? null
}

export async function getPublicEventWinners(eventId: string): Promise<PublicEventWinner[]> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(eventId)) {
    return []
  }
  const { data, error } = await publicSupabaseClient().rpc("get_public_event_winners", {
    p_event_id: eventId,
  })
  if (error) throw new Error(`Could not load published event winners: ${error.message}`)

  return ((data ?? []) as {
    id: string
    participant_name: string
    team_name: string | null
    position: number
    award_title: string | null
  }[]).map((winner) => ({
    id: winner.id,
    participantName: winner.participant_name,
    teamName: winner.team_name,
    position: winner.position,
    awardTitle: winner.award_title,
  }))
}

export async function getEventCatalogForDisplay() {
  let publicEvents: PublicEvent[] = []
  let warning: string | null = null

  try {
    publicEvents = await getPublicEvents()
  } catch (error) {
    console.error("Could not load public events from Supabase; showing the starter catalog.", error)
    warning = "Live event data is unavailable. Showing event previews; registration is unavailable until Supabase is connected."
  }

  const eventsById = new Map<string, FestEvent>()
  for (const event of starterEventCatalog) eventsById.set(event.slug, event)
  publicEvents.forEach((event, index) => {
    eventsById.set(event.id, toFestEvent(event, index))
  })

  return { events: [...eventsById.values()], warning }
}

export async function getEventForDisplay(eventId: string) {
  const starterEvent = getStarterEventBySlug(eventId)

  try {
    const publicEvent = await getPublicEvent(eventId)
    return {
      event: publicEvent ? toFestEvent(publicEvent) : starterEvent,
      warning: null,
    }
  } catch (error) {
    if (!starterEvent) throw error

    console.error("Could not load this event from Supabase; showing its starter details.", error)
    return {
      event: starterEvent,
      warning: "Live event data is unavailable. This is a preview; registration is not available yet.",
    }
  }
}

function formatDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

function teamFormatLabel(teamFormat: PublicTeamFormat) {
  switch (teamFormat) {
    case "individual":
      return { format: "Individual entry", teamSize: "One participant" }
    case "up-to-two":
      return { format: "Individual or team", teamSize: "Up to 2 participants" }
    case "exactly-two":
      return { format: "Team event", teamSize: "Exactly 2 participants" }
    case "two-or-three":
      return { format: "Team event", teamSize: "2–3 participants" }
    case "demo-team":
      return { format: "Individual or team", teamSize: "Up to 3 participants" }
  }
}

function categoryIcon(category: string): EventIconName {
  const value = category.toLowerCase()
  if (value.includes("quiz")) return "quiz"
  if (value.includes("paper") || value.includes("research")) return "paper"
  if (value.includes("poster")) return "poster"
  if (value.includes("design")) return "design"
  if (value.includes("pitch")) return "pitch"
  if (value.includes("ai")) return "ai"
  if (value.includes("data")) return "data"
  if (value.includes("cyber")) return "cyber"
  if (value.includes("expo") || value.includes("app")) return "expo"
  return "innovation"
}

export function toFestEvent(event: PublicEvent, index = 0): FestEvent {
  const { format, teamSize } = teamFormatLabel(event.teamFormat)
  const details = event.displayDetails
  const fee = `₹${event.fee.toLocaleString("en-IN")} ${
    event.teamFormat === "individual" ? "per participant" : "per team"
  }`
  const registrationOpen =
    event.status === "published" &&
    Date.parse(event.registrationDeadline) > Date.now() &&
    event.registrationCount < event.capacity
  const content: EventContent = {
    overviewTitle: details?.overviewTitle || "Event information",
    overview:
      details?.overview ||
      event.description ||
      `${event.title} is organized by ${event.departmentName}.`,
    metrics: [
      {
        label: event.teamFormat === "individual" ? "EVENT FORMAT" : "TEAM FORMAT",
        value: teamSize,
        description: format,
      },
      {
        label: "REGISTRATION FEE",
        value: fee,
        description: "Payment status is confirmed by the organizers.",
      },
      {
        label: "SCHEDULE",
        value: formatDate(event.eventDate),
        description: event.venue,
      },
    ],
    sections: details?.sections ?? [],
  }

  return {
    slug: event.id,
    number: String(index + 1).padStart(2, "0"),
    category: event.category,
    department: event.departmentName,
    title: event.title,
    description: event.description,
    icon: categoryIcon(event.category),
    format,
    focus: details?.focus || event.description || event.category,
    bring: details?.bring || `${formatDate(event.eventDate)} · ${event.venue}`,
    heroImage: event.posterUrl || undefined,
    content,
    registration: {
      teamFormat: event.teamFormat,
      fee,
      teamSize,
      paymentAmount: event.fee,
      registrationDeadline: event.registrationDeadline,
      registrationsRemaining: Math.max(0, event.capacity - event.registrationCount),
    },
    registrationOpen,
  }
}
