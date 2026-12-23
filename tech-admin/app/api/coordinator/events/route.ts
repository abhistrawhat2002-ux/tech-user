import { NextResponse } from "next/server"
import {
  bodyText,
  databaseErrorResponse,
  isUuid,
  noStoreJson,
  readJsonObject,
} from "@/lib/event-admin-api"
import { withCoordinator } from "@/lib/coordinator-api"
import { supabaseAdmin } from "@/lib/supabase-admin"

type EventRow = {
  id: string
  title: string
  event_date: string
  status: string
  capacity: number
  registration_deadline: string
}

export async function GET(request: Request) {
  return withCoordinator(request, "coordinator events", async (_userId, _coordinatorId, eventIds) => {
    if (eventIds.length === 0) return noStoreJson({ items: [] })
    if (eventIds.length > 1) {
      return NextResponse.json(
        { error: "Your coordinator account is assigned to multiple events. Ask an administrator to correct the assignment." },
        { status: 409, headers: { "Cache-Control": "private, no-store" } }
      )
    }

    const { data, error } = await supabaseAdmin
      .from("events")
      .select("id,title,event_date,status,capacity,registration_deadline")
      .in("id", eventIds)
      .order("event_date", { ascending: false })
      .order("title", { ascending: true })

    if (error) return databaseErrorResponse(error, "coordinator events")
    const items = ((data ?? []) as EventRow[]).map((event) => ({
      id: event.id,
      title: event.title,
      eventDate: event.event_date,
      status: event.status,
      capacity: event.capacity,
      registrationDeadline: event.registration_deadline,
    }))
    return noStoreJson({ items })
  })
}

export async function PATCH(request: Request) {
  return withCoordinator(request, "coordinator event management", async (_userId, coordinatorId, eventIds) => {
    if (eventIds.length !== 1) {
      return NextResponse.json({ error: "Your account must have exactly one assigned event." }, { status: 409 })
    }

    const parsed = await readJsonObject(request, 8_000)
    if (!parsed.ok) return parsed.response
    const eventId = bodyText(parsed.body, "eventId")
    const action = bodyText(parsed.body, "action")
    if (!isUuid(eventId) || !eventIds.includes(eventId)) {
      return NextResponse.json({ error: "Event is not assigned to your coordinator account." }, { status: 404 })
    }
    if (action !== "close" && action !== "reopen" && action !== "update") {
      return NextResponse.json({ error: "Choose close, reopen, or update." }, { status: 400 })
    }

    let capacity: number | null = null
    let registrationDeadline: string | null = null
    if (action === "update") {
      if ("capacity" in parsed.body) {
        capacity = typeof parsed.body.capacity === "number" ? parsed.body.capacity : Number.NaN
        if (!Number.isInteger(capacity) || capacity < 1 || capacity > 1_000_000) {
          return NextResponse.json({ error: "Capacity must be a whole number between 1 and 1,000,000." }, { status: 400 })
        }
      }
      if ("registrationDeadline" in parsed.body) {
        const deadline = bodyText(parsed.body, "registrationDeadline")
        const parsedDeadline = Date.parse(deadline)
        if (!deadline || !Number.isFinite(parsedDeadline)) {
          return NextResponse.json({ error: "Choose a valid registration deadline." }, { status: 400 })
        }
        registrationDeadline = new Date(parsedDeadline).toISOString()
      }
      if (capacity === null && registrationDeadline === null) {
        return NextResponse.json({ error: "Change capacity or registration deadline before saving." }, { status: 400 })
      }
    }

    const { error } = await supabaseAdmin.rpc("coordinator_manage_assigned_event", {
      p_event_id: eventId,
      p_coordinator_id: coordinatorId,
      p_action: action,
      p_capacity: capacity,
      p_registration_deadline: registrationDeadline,
    })
    if (error) {
      if (error.code === "42501") {
        return NextResponse.json({ error: "This action is not permitted for your coordinator account." }, { status: 403 })
      }
      if (error.code === "22023") {
        return NextResponse.json({ error: error.message }, { status: 409 })
      }
      return databaseErrorResponse(error, "coordinator event management")
    }

    return noStoreJson({ updated: true })
  })
}
