import { NextResponse } from "next/server"
import {
  bodyText,
  databaseErrorResponse,
  isUuid,
  noStoreJson,
  parsePage,
  readJsonObject,
} from "@/lib/event-admin-api"
import { withCoordinator } from "@/lib/coordinator-api"
import { supabaseAdmin } from "@/lib/supabase-admin"

const PAGE_SIZE = 100

type Relation<T> = T | T[] | null
type RegistrationRow = {
  id: string
  participant_name: string
  participant_email: string
  participant_phone: string
  college_name: string | null
  team_name: string | null
  leader_roll_number: string | null
  leader_department: string | null
  leader_section: string | null
  leader_year: string | null
  team_members: unknown
  registered_at: string
  event_payments: Relation<{ status: string }>
}
type ScoreRow = {
  id: string
  registration_id: string
  judge_name: string
  score: number
  notes: string
  updated_at: string
}
type WinnerRow = {
  id: string
  registration_id: string
  position: number
  award_title: string | null
  total_score: number | null
  status: "draft" | "published"
  event_registrations: Relation<{ participant_name: string; participant_email: string }>
}

function awardTitle(position: number) {
  const mod100 = position % 100
  const suffix = mod100 >= 11 && mod100 <= 13
    ? "th"
    : position % 10 === 1
      ? "st"
      : position % 10 === 2
        ? "nd"
        : position % 10 === 3
          ? "rd"
          : "th"
  return `${position}${suffix} Place`
}

function one<T>(relation: Relation<T>): T | null {
  return Array.isArray(relation) ? relation[0] ?? null : relation
}

async function getAssignedEvent(eventId: string) {
  const { data, error } = await supabaseAdmin
    .from("events")
    .select("id,status")
    .eq("id", eventId)
    .maybeSingle()
  return { data, error }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  return withCoordinator(request, "coordinator event results", async (_userId, coordinatorId, eventIds) => {
    const { eventId } = await params
    if (!isUuid(eventId)) {
      return NextResponse.json({ error: "Choose a valid event." }, { status: 400 })
    }
    if (!eventIds.includes(eventId)) {
      return NextResponse.json({ error: "Event is not assigned to your coordinator account." }, { status: 404 })
    }

    const { data: event, error: eventError } = await getAssignedEvent(eventId)
    if (eventError) return databaseErrorResponse(eventError, "coordinator event results")
    if (!event) return NextResponse.json({ error: "Assigned event was not found." }, { status: 404 })
    const searchParams = new URL(request.url).searchParams
    const page = parsePage(searchParams)
    if (page === null) return NextResponse.json({ error: "Invalid participants page." }, { status: 400 })

    const { data, error, count } = await supabaseAdmin
      .from("event_registrations")
      .select(
        "id,participant_name,participant_email,participant_phone,college_name,team_name,leader_roll_number,leader_department,leader_section,leader_year,team_members,registered_at,event_payments(status),events!inner(id,status)",
        { count: "exact" }
      )
      .eq("event_id", eventId)
      .eq("status", "registered")
      .order("participant_name", { ascending: true })
      .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)

    if (error) return databaseErrorResponse(error, "coordinator event participants")
    const registrations = (data ?? []) as RegistrationRow[]
    const registrationIds = registrations.map((registration) => registration.id)
    const { data: scoreData, error: scoreError } = registrationIds.length
      ? await supabaseAdmin
          .from("event_scores")
          .select("id,registration_id,judge_name,score,notes,updated_at")
          .eq("event_id", eventId)
          .in("registration_id", registrationIds)
          .order("judge_name", { ascending: true })
      : { data: [], error: null }
    if (scoreError) return databaseErrorResponse(scoreError, "coordinator event participant scores")

    const scoresByRegistration = new Map<string, ScoreRow[]>()
    for (const score of (scoreData ?? []) as ScoreRow[]) {
      const current = scoresByRegistration.get(score.registration_id) ?? []
      current.push({ ...score, score: Number(score.score) })
      scoresByRegistration.set(score.registration_id, current)
    }

    const { data: winnerData, error: winnerError } = await supabaseAdmin
      .from("event_winners")
      .select("id,registration_id,position,award_title,total_score,status,event_registrations(participant_name,participant_email),events!inner(id,status)")
      .eq("event_id", eventId)
      .order("position", { ascending: true })
    if (winnerError) return databaseErrorResponse(winnerError, "coordinator event winners")

    const items = registrations.map((registration) => {
      const scores = scoresByRegistration.get(registration.id) ?? []
      const coordinatorScore = scores.find((score) => score.judge_name === `Coordinator [${coordinatorId}]`)
      return {
        id: registration.id,
        participantName: registration.participant_name,
        participantEmail: registration.participant_email,
        participantPhone: registration.participant_phone,
        collegeName: registration.college_name,
        teamName: registration.team_name,
        rollNumber: registration.leader_roll_number,
        department: registration.leader_department,
        section: registration.leader_section,
        year: registration.leader_year,
        teamMembers: Array.isArray(registration.team_members) ? registration.team_members : [],
        registeredAt: registration.registered_at,
        paymentStatus: one(registration.event_payments)?.status ?? "pending",
        scores,
        coordinatorScore: coordinatorScore?.score ?? null,
        coordinatorScoreNotes: coordinatorScore?.notes ?? "",
        totalScore: scores.reduce((total, score) => total + score.score, 0),
      }
    })
    const winners = ((winnerData ?? []) as WinnerRow[]).map((winner) => {
      const participant = one(winner.event_registrations)
      return {
        id: winner.id,
        registrationId: winner.registration_id,
        participantName: participant?.participant_name ?? "Participant unavailable",
        participantEmail: participant?.participant_email ?? "",
        position: winner.position,
        awardTitle: winner.award_title,
        totalScore: winner.total_score === null ? null : Number(winner.total_score),
        status: winner.status,
      }
    })
    const total = count ?? 0

    return noStoreJson({
      items,
      winners,
      page,
      pageSize: PAGE_SIZE,
      total,
      totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    })
  })
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  return withCoordinator(request, "coordinator event result update", async (_userId, coordinatorId, eventIds) => {
    const { eventId } = await params
    if (!isUuid(eventId)) return NextResponse.json({ error: "Choose a valid event." }, { status: 400 })
    if (!eventIds.includes(eventId)) {
      return NextResponse.json({ error: "Event is not assigned to your coordinator account." }, { status: 404 })
    }

    const { data: event, error: eventError } = await getAssignedEvent(eventId)
    if (eventError) return databaseErrorResponse(eventError, "coordinator event result update")
    if (!event) return NextResponse.json({ error: "Assigned event was not found." }, { status: 404 })

    const parsed = await readJsonObject(request, 32_000)
    if (!parsed.ok) return parsed.response
    const action = bodyText(parsed.body, "action")

    if (action === "score") {
      if (event.status !== "closed" && event.status !== "completed") {
        return NextResponse.json({ error: "Marks can be entered after registration is closed." }, { status: 409 })
      }
      const registrationId = bodyText(parsed.body, "registrationId")
      const score = typeof parsed.body.score === "number" ? parsed.body.score : Number.NaN
      const notes = typeof parsed.body.notes === "string" ? parsed.body.notes.trim() : ""
      if (!isUuid(registrationId) || !Number.isFinite(score) || score < 0 || score > 1000 || notes.length > 1000) {
        return NextResponse.json({ error: "Enter valid marks from 0 to 1,000 and notes up to 1,000 characters." }, { status: 400 })
      }

      const { error } = await supabaseAdmin.rpc("save_coordinator_event_score", {
        p_event_id: eventId,
        p_registration_id: registrationId,
        p_coordinator_id: coordinatorId,
        p_user_id: _userId,
        p_score: score,
        p_notes: notes,
      })
      if (error) {
        if (error.code === "22023") return NextResponse.json({ error: error.message }, { status: 409 })
        return databaseErrorResponse(error, "coordinator participant marks")
      }
      return noStoreJson({ saved: true })
    }

    if (action === "calculate") {
      if (event.status !== "closed" && event.status !== "completed") {
        return NextResponse.json({ error: "Calculate winners after registration is closed." }, { status: 409 })
      }
      const topCount = typeof parsed.body.topCount === "number" ? parsed.body.topCount : Number.NaN
      if (!Number.isInteger(topCount) || topCount < 1 || topCount > 100) {
        return NextResponse.json({ error: "Choose between 1 and 100 winner positions." }, { status: 400 })
      }
      const { data, error } = await supabaseAdmin.rpc("calculate_event_winners", {
        p_event_id: eventId,
        p_top_count: topCount,
      })
      if (error) {
        if (error.code === "22023") return NextResponse.json({ error: error.message }, { status: 409 })
        return databaseErrorResponse(error, "coordinator winner calculation")
      }
      return noStoreJson({ items: data ?? [] })
    }

    if (event.status !== "completed") {
      return NextResponse.json({ error: "Manual result changes are available after the event is completed." }, { status: 409 })
    }

    if (action === "publish") {
      const { data, error } = await supabaseAdmin.rpc("publish_coordinator_event_winners", {
        p_event_id: eventId,
        p_coordinator_id: coordinatorId,
      })
      if (error) return databaseErrorResponse(error, "coordinator event result publish")
      return noStoreJson({ published: Number(data ?? 0) })
    }

    if (action !== "save") {
      return NextResponse.json({ error: "Choose save or publish." }, { status: 400 })
    }

    const rawWinners = parsed.body.winners
    if (!Array.isArray(rawWinners) || rawWinners.length > 100) {
      return NextResponse.json({ error: "Select no more than 100 winners." }, { status: 400 })
    }

    const seenRegistrations = new Set<string>()
    const winners: { registration_id: string; position: number; award_title: string }[] = []
    for (const rawWinner of rawWinners) {
      if (typeof rawWinner !== "object" || rawWinner === null || Array.isArray(rawWinner)) {
        return NextResponse.json({ error: "Enter valid winner selections." }, { status: 400 })
      }
      const winner = rawWinner as Record<string, unknown>
      const registrationId = typeof winner.registrationId === "string" ? winner.registrationId.trim() : ""
      const position = typeof winner.position === "number" ? winner.position : Number.NaN
      if (
        !isUuid(registrationId) ||
        !Number.isInteger(position) ||
        position < 1 ||
        position > 100 ||
        seenRegistrations.has(registrationId)
      ) {
        return NextResponse.json({ error: "Choose a unique participant and a rank from 1 to 100 for each winner." }, { status: 400 })
      }
      seenRegistrations.add(registrationId)
      winners.push({
        registration_id: registrationId,
        position,
        award_title: awardTitle(position),
      })
    }

    const { data, error } = await supabaseAdmin.rpc("save_event_winner_drafts", {
      p_event_id: eventId,
      p_coordinator_id: coordinatorId,
      p_winners: winners.map(({ registration_id, position, award_title }) => ({
        registration_id,
        rank_position: position,
        award_title,
      })),
    })
    if (error) return databaseErrorResponse(error, "coordinator event result save")
    return noStoreJson({ items: data ?? [] })
  })
}
