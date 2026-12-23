import { NextResponse } from "next/server"
import {
  bodyText,
  databaseErrorResponse,
  isUuid,
  noStoreJson,
  parsePage,
  readJsonObject,
  withEventAdmin,
} from "@/lib/event-admin-api"
import { supabaseAdmin } from "@/lib/supabase-admin"

const PAGE_SIZE = 100
const MAX_SCORE_ROWS = 1000

type Relation<T> = T | T[] | null
type RegistrationRow = {
  id: string
  participant_name: string
  participant_email: string
  team_name: string | null
  registered_at: string
  event_payments: Relation<{ status: "success" | "not_required" }>
}
type ScoreRow = {
  id: string
  registration_id: string
  judge_name: string
  updated_by: string | null
  score: number
  notes: string
  updated_at: string
}
type CoordinatorRow = { user_id: string; full_name: string }

function one<T>(value: Relation<T> | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export async function GET(request: Request) {
  return withEventAdmin(request, "admin winner score list", async () => {
    const params = new URL(request.url).searchParams
    const eventId = params.get("eventId") ?? ""
    const page = parsePage(params)
    if (!isUuid(eventId)) return NextResponse.json({ error: "Choose a valid event." }, { status: 400 })
    if (page === null) return NextResponse.json({ error: "Invalid scores page." }, { status: 400 })

    const { data, error, count } = await supabaseAdmin
      .from("event_registrations")
      .select(
        "id,participant_name,participant_email,team_name,registered_at,event_payments!inner(status)",
        { count: "exact" },
      )
      .eq("event_id", eventId)
      .eq("status", "registered")
      .in("event_payments.status", ["success", "not_required"])
      .order("participant_name", { ascending: true })
      .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)

    if (error) return databaseErrorResponse(error, "admin winner score participants")
    const registrations = (data ?? []) as RegistrationRow[]
    const registrationIds = registrations.map((registration) => registration.id)
    const { data: scoreData, error: scoreError } = registrationIds.length
      ? await supabaseAdmin
          .from("event_scores")
          .select("id,registration_id,judge_name,updated_by,score,notes,updated_at")
          .eq("event_id", eventId)
          .in("registration_id", registrationIds)
          .order("judge_name", { ascending: true })
      : { data: [], error: null }

    if (scoreError) return databaseErrorResponse(scoreError, "admin winner score list")
    const scores = (scoreData ?? []) as ScoreRow[]
    const coordinatorUserIds = [...new Set(scores.map((score) => score.updated_by).filter((id): id is string => id !== null))]
    const { data: coordinatorData, error: coordinatorError } = coordinatorUserIds.length
      ? await supabaseAdmin
          .from("coordinators")
          .select("user_id,full_name")
          .in("user_id", coordinatorUserIds)
      : { data: [], error: null }
    if (coordinatorError) return databaseErrorResponse(coordinatorError, "admin winner coordinator names")
    const coordinatorNames = new Map(
      ((coordinatorData ?? []) as CoordinatorRow[]).map((coordinator) => [
        coordinator.user_id,
        `Coordinator: ${coordinator.full_name}`,
      ]),
    )
    const scoresByRegistration = new Map<string, ScoreRow[]>()
    for (const score of scores) {
      const current = scoresByRegistration.get(score.registration_id) ?? []
      current.push({
        ...score,
        judge_name: coordinatorNames.get(score.updated_by ?? "") ?? score.judge_name,
        score: Number(score.score),
      })
      scoresByRegistration.set(score.registration_id, current)
    }

    const result = {
      items: registrations.map((registration) => ({
        id: registration.id,
        participantName: registration.participant_name,
        participantEmail: registration.participant_email,
        teamName: registration.team_name,
        registeredAt: registration.registered_at,
        paymentStatus: one(registration.event_payments)?.status ?? "pending",
        scores: scoresByRegistration.get(registration.id) ?? [],
      })),
      page,
      pageSize: PAGE_SIZE,
      total: count ?? 0,
      totalPages: Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE)),
    }
    return noStoreJson(result)
  })
}

export async function POST(request: Request) {
  return withEventAdmin(request, "admin winner score save", async (userId) => {
    const parsed = await readJsonObject(request)
    if (!parsed.ok) return parsed.response

    const eventId = bodyText(parsed.body, "eventId")
    const judgeName = bodyText(parsed.body, "judgeName")
    const rawItems = parsed.body.items
    if (!isUuid(eventId)) return NextResponse.json({ error: "Choose a valid event." }, { status: 400 })
    if (!judgeName || judgeName.length > 120) {
      return NextResponse.json({ error: "Enter a judge name up to 120 characters." }, { status: 400 })
    }
    if (!Array.isArray(rawItems) || rawItems.length < 1 || rawItems.length > MAX_SCORE_ROWS) {
      return NextResponse.json({ error: "Submit between 1 and 1,000 scores at a time." }, { status: 400 })
    }

    const items: { registrationId: string; score: number; notes: string }[] = []
    const seen = new Set<string>()
    for (const item of rawItems) {
      if (!record(item)) return NextResponse.json({ error: "Enter valid score rows." }, { status: 400 })
      const registrationId = typeof item.registrationId === "string" ? item.registrationId.trim() : ""
      const score = typeof item.score === "number" ? item.score : Number.NaN
      const notes = typeof item.notes === "string" ? item.notes.trim() : ""
      if (
        !isUuid(registrationId) ||
        seen.has(registrationId) ||
        !Number.isFinite(score) ||
        score < 0 ||
        score > 1000 ||
        notes.length > 1000
      ) {
        return NextResponse.json({ error: "Enter one valid score from 0 to 1,000 for each participant." }, { status: 400 })
      }
      seen.add(registrationId)
      items.push({ registrationId, score, notes })
    }

    const { data: event, error: eventError } = await supabaseAdmin
      .from("events")
      .select("status")
      .eq("id", eventId)
      .maybeSingle()
    if (eventError) return databaseErrorResponse(eventError, "admin winner score save")
    if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 })
    if (event.status !== "completed") {
      return NextResponse.json({ error: "Scores can be entered after the event is completed." }, { status: 409 })
    }

    const { data: eligible, error: eligibleError } = await supabaseAdmin
      .from("event_registrations")
      .select("id,event_payments!inner(status)")
      .eq("event_id", eventId)
      .eq("status", "registered")
      .in("event_payments.status", ["success", "not_required"])
      .in("id", items.map((item) => item.registrationId))
    if (eligibleError) return databaseErrorResponse(eligibleError, "admin winner score eligibility")
    if ((eligible ?? []).length !== items.length) {
      return NextResponse.json({ error: "Scores can only be saved for active, paid event registrations." }, { status: 400 })
    }

    const { data, error } = await supabaseAdmin
      .from("event_scores")
      .upsert(
        items.map((item) => ({
          event_id: eventId,
          registration_id: item.registrationId,
          judge_name: judgeName,
          score: item.score,
          notes: item.notes,
          updated_by: userId,
        })),
        { onConflict: "event_id,registration_id,judge_name" },
      )
      .select("id")
    if (error) return databaseErrorResponse(error, "admin winner score save")
    return noStoreJson({ saved: data?.length ?? 0 })
  })
}
