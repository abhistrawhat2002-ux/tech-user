import { NextResponse } from "next/server"
import {
  bodyText,
  databaseErrorResponse,
  isUuid,
  noStoreJson,
  readJsonObject,
  withEventAdmin,
} from "@/lib/event-admin-api"
import { supabaseAdmin } from "@/lib/supabase-admin"
import type { EventWinner, WinnerStatus } from "@/lib/event-management"

type Relation<T> = T | T[] | null
type WinnerRow = {
  id: string
  event_id: string
  registration_id: string
  position: number
  total_score: number | null
  award_title: string | null
  status: WinnerStatus
  events: Relation<{ title: string; event_date: string; status: string }>
  event_registrations: Relation<{ participant_name: string; participant_email: string }>
}
type AdminWinner = EventWinner & { eventStatus: string }

function one<T>(value: Relation<T> | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

function toWinner(row: WinnerRow): AdminWinner {
  const event = one(row.events)
  const registration = one(row.event_registrations)
  return {
    id: row.id,
    eventId: row.event_id,
    eventTitle: event?.title ?? "Event unavailable",
    eventDate: event?.event_date ?? "",
    eventStatus: event?.status ?? "unknown",
    registrationId: row.registration_id,
    participantName: registration?.participant_name ?? "Participant unavailable",
    participantEmail: registration?.participant_email ?? "",
    position: row.position,
    totalScore: row.total_score === null ? null : Number(row.total_score),
    awardTitle: row.award_title,
    status: row.status,
  }
}

export async function GET(request: Request) {
  return withEventAdmin(request, "admin event winners", async () => {
    const { data, error } = await supabaseAdmin
      .from("event_winners")
      .select("id,event_id,registration_id,position,total_score,award_title,status,events(title,event_date,status),event_registrations(participant_name,participant_email)")
      .order("event_id", { ascending: true })
      .order("position", { ascending: true })

    if (error) return databaseErrorResponse(error, "admin event winners")
    return noStoreJson({ items: ((data ?? []) as WinnerRow[]).map(toWinner) })
  })
}

export async function POST(request: Request) {
  return withEventAdmin(request, "admin event winner calculation", async () => {
    const parsed = await readJsonObject(request)
    if (!parsed.ok) return parsed.response

    if (bodyText(parsed.body, "action") !== "calculate") {
      return NextResponse.json({ error: "Choose the calculate action." }, { status: 400 })
    }
    const eventId = bodyText(parsed.body, "eventId")
    const topCount = typeof parsed.body.topCount === "number" ? parsed.body.topCount : Number.NaN
    if (!isUuid(eventId)) return NextResponse.json({ error: "Choose a valid event." }, { status: 400 })
    if (!Number.isInteger(topCount) || topCount < 1 || topCount > 100) {
      return NextResponse.json({ error: "Choose between 1 and 100 winner positions." }, { status: 400 })
    }
    const { data: event, error: eventError } = await supabaseAdmin
      .from("events")
      .select("status")
      .eq("id", eventId)
      .maybeSingle()
    if (eventError) return databaseErrorResponse(eventError, "admin event winner calculation")
    if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 })
    if (event.status !== "completed") {
      return NextResponse.json({ error: "Calculate winners after the event is completed." }, { status: 409 })
    }

    const { data, error } = await supabaseAdmin.rpc("calculate_event_winners", {
      p_event_id: eventId,
      p_top_count: topCount,
    })
    if (error) {
      if (error.code === "22023") {
        return NextResponse.json({ error: error.message }, { status: 409 })
      }
      return databaseErrorResponse(error, "admin event winner calculation")
    }
    return noStoreJson({ items: data ?? [] })
  })
}

export async function PATCH(request: Request) {
  return withEventAdmin(request, "admin event winner update", async () => {
    const parsed = await readJsonObject(request)
    if (!parsed.ok) return parsed.response

    const status = bodyText(parsed.body, "status")
    const eventId = bodyText(parsed.body, "eventId")
    if (eventId && status === "published") {
      if (!isUuid(eventId)) return NextResponse.json({ error: "Choose a valid event." }, { status: 400 })
      const { data: event, error: eventError } = await supabaseAdmin
        .from("events")
        .select("status")
        .eq("id", eventId)
        .maybeSingle()
      if (eventError) return databaseErrorResponse(eventError, "admin event winner publish")
      if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 })
      if (event.status !== "completed") {
        return NextResponse.json({ error: "Publish winners after the event is completed." }, { status: 409 })
      }

      const { data, error } = await supabaseAdmin
        .from("event_winners")
        .update({ status: "published" })
        .eq("event_id", eventId)
        .eq("status", "draft")
        .select("id")
      if (error) return databaseErrorResponse(error, "admin event winner publish")
      return noStoreJson({ published: data?.length ?? 0 })
    }

    const id = bodyText(parsed.body, "id")
    if (!isUuid(id)) return NextResponse.json({ error: "Choose a valid winner." }, { status: 400 })
    if (status !== "draft" && status !== "published") {
      return NextResponse.json({ error: "Choose a valid winner status." }, { status: 400 })
    }

    const { data, error } = await supabaseAdmin
      .from("event_winners")
      .update({ status })
      .eq("id", id)
      .select("id,status")
      .maybeSingle()

    if (error) return databaseErrorResponse(error, "admin event winner update")
    if (!data) return NextResponse.json({ error: "Winner not found." }, { status: 404 })
    return noStoreJson({ item: data })
  })
}

export async function DELETE(request: Request) {
  return withEventAdmin(request, "admin event winner draft removal", async () => {
    const parsed = await readJsonObject(request)
    if (!parsed.ok) return parsed.response
    const eventId = bodyText(parsed.body, "eventId")
    if (!isUuid(eventId)) return NextResponse.json({ error: "Choose a valid event." }, { status: 400 })

    const { data, error } = await supabaseAdmin
      .from("event_winners")
      .delete()
      .eq("event_id", eventId)
      .eq("status", "draft")
      .select("id")
    if (error) return databaseErrorResponse(error, "admin event winner draft removal")
    return noStoreJson({ removed: data?.length ?? 0 })
  })
}
