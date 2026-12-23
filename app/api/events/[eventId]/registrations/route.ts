import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const PHONE_PATTERN = /^[+0-9 ()-]{8,20}$/
const YEARS = new Set(["1st year", "2nd year", "3rd year", "4th year", "PG / Other"])
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

type TeamMember = {
  name: string
  rollNumber: string
  phone: string
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : ""
}

function parseMember(value: unknown): TeamMember | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null
  const member = value as Record<string, unknown>
  const parsed = {
    name: text(member.name),
    rollNumber: text(member.rollNumber),
    phone: text(member.phone),
  }
  if (
    !parsed.name || parsed.name.length > 160 ||
    !parsed.rollNumber || parsed.rollNumber.length > 80 ||
    (parsed.phone && !PHONE_PATTERN.test(parsed.phone))
  ) {
    return null
  }
  return parsed
}

function memberCountIsValid(teamFormat: string, count: number) {
  if (teamFormat === "individual") return count === 0
  if (teamFormat === "exactly-two") return count <= 1
  if (teamFormat === "two-or-three") return count <= 2
  if (teamFormat === "up-to-two") return count <= 1
  return count <= 2
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await context.params
  if (!UUID_PATTERN.test(eventId)) {
    return NextResponse.json({ error: "Choose a valid event." }, { status: 400 })
  }

  const supabase = await createSupabaseServerClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError && !/auth session missing/i.test(authError.message)) {
    console.error("[event registration] could not verify Supabase session:", authError.message)
    return NextResponse.json({ error: "Could not verify your event account. Please try again." }, { status: 503 })
  }
  if (!user?.email) {
    return NextResponse.json({ error: "Log in with your event account to check registration status." }, { status: 401 })
  }

  const { data: registrations, error: registrationError } = await supabase
    .from("event_registrations")
    .select("id,reference_code,registered_at")
    .eq("event_id", eventId)
    .eq("auth_user_id", user.id)
    .eq("status", "registered")
    .order("registered_at", { ascending: false })

  if (registrationError) {
    console.error("[event registration] existing registration lookup failed:", registrationError.message)
    return NextResponse.json({ error: "Your registration status could not be checked." }, { status: 500 })
  }
  const activeRegistrations = registrations ?? []
  if (!activeRegistrations.length) {
    return NextResponse.json(
      { registration: null },
      { headers: { "Cache-Control": "private, no-store" } }
    )
  }

  const registrationIds = activeRegistrations.map((registration) => registration.id)
  const { data: payments, error: paymentError } = await supabase
    .from("event_payments")
    .select("registration_id,status")
    .in("registration_id", registrationIds)

  if (paymentError) {
    console.error("[event registration] existing payment lookup failed:", paymentError.message)
    return NextResponse.json({ error: "Your registration payment status could not be checked." }, { status: 500 })
  }

  const paymentStatuses = new Map(
    (payments ?? []).map((payment) => [payment.registration_id, payment.status])
  )
  const completedRegistration = activeRegistrations.find((registration) => {
    const paymentStatus = paymentStatuses.get(registration.id)
    return paymentStatus === "success" || paymentStatus === "not_required"
  })
  const registration = completedRegistration ?? activeRegistrations[0]
  if (!registration) {
    return NextResponse.json({ registration: null }, { status: 200 })
  }

  return NextResponse.json(
    {
      registration: {
        id: registration.id,
        referenceCode: registration.reference_code,
        paymentStatus: paymentStatuses.get(registration.id) ?? null,
      },
    },
    { headers: { "Cache-Control": "private, no-store" } }
  )
}

export async function POST(
  request: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await context.params
  if (!UUID_PATTERN.test(eventId)) {
    return NextResponse.json({ error: "Choose a valid event." }, { status: 400 })
  }

  let bodyText: string
  try {
    bodyText = await request.text()
  } catch (error) {
    console.error("[event registration] request body could not be read:", error)
    return NextResponse.json({ error: "The registration could not be submitted." }, { status: 400 })
  }

  if (new TextEncoder().encode(bodyText).byteLength > 24_000) {
    return NextResponse.json({ error: "The registration details are too large." }, { status: 413 })
  }

  let body: unknown
  try {
    body = JSON.parse(bodyText)
  } catch {
    return NextResponse.json({ error: "Enter valid registration details." }, { status: 400 })
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json({ error: "Enter valid registration details." }, { status: 400 })
  }

  const values = body as Record<string, unknown>
  const leaderName = text(values.leaderName)
  const participantPhone = text(values.leaderMobile)
  const teamName = text(values.teamName)
  const leaderRollNumber = text(values.leaderRollNumber)
  const leaderDepartment = text(values.leaderDepartment)
  const leaderSection = text(values.leaderSection)
  const leaderYear = text(values.leaderYear)
  const organizerNotes = text(values.organizerNotes)

  if (!leaderName || leaderName.length > 160) {
    return NextResponse.json({ error: "Enter a participant name up to 160 characters." }, { status: 400 })
  }
  if (!PHONE_PATTERN.test(participantPhone)) {
    return NextResponse.json({ error: "Enter a valid participant phone number." }, { status: 400 })
  }
  if (!leaderRollNumber || leaderRollNumber.length > 80) {
    return NextResponse.json({ error: "Enter a valid roll number up to 80 characters." }, { status: 400 })
  }
  if (!leaderDepartment || leaderDepartment.length > 120) {
    return NextResponse.json({ error: "Enter a department up to 120 characters." }, { status: 400 })
  }
  if (!leaderSection || leaderSection.length > 40) {
    return NextResponse.json({ error: "Enter a section up to 40 characters." }, { status: 400 })
  }
  if (!YEARS.has(leaderYear)) {
    return NextResponse.json({ error: "Choose a valid year of study." }, { status: 400 })
  }
  if (teamName.length > 120) {
    return NextResponse.json({ error: "Enter a team name up to 120 characters." }, { status: 400 })
  }
  if (organizerNotes.length > 1000) {
    return NextResponse.json({ error: "Organizer notes must be 1,000 characters or fewer." }, { status: 400 })
  }
  if (!Array.isArray(values.members) || values.members.length > 2) {
    return NextResponse.json({ error: "Enter valid team member details." }, { status: 400 })
  }
  const parsedMembers = values.members.map(parseMember)
  if (parsedMembers.some((member) => member === null)) {
    return NextResponse.json(
      { error: "Complete each team member's name and roll number, and enter a valid phone number." },
      { status: 400 }
    )
  }
  const members = parsedMembers.filter((member): member is TeamMember => member !== null)

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    console.error("[event registration] Supabase is not configured.")
    return NextResponse.json({ error: "The registration service is not configured." }, { status: 503 })
  }

  const supabase = await createSupabaseServerClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError && !/auth session missing/i.test(authError.message)) {
    console.error("[event registration] could not verify Supabase session:", authError.message)
    return NextResponse.json({ error: "Could not verify your event account. Please try again." }, { status: 503 })
  }
  if (!user?.email) {
    return NextResponse.json({ error: "Log in with your event account before registering." }, { status: 401 })
  }

  const { data: event, error: eventError } = await supabase
    .from("events")
    .select("team_format,status")
    .eq("id", eventId)
    .neq("status", "draft")
    .maybeSingle()
  if (eventError) {
    console.error("[event registration] event lookup failed:", eventError.message)
    return NextResponse.json({ error: "The event could not be checked right now." }, { status: 500 })
  }
  if (!event) return NextResponse.json({ error: "This event is not available for registration." }, { status: 404 })
  if (event.status !== "published") {
    return NextResponse.json({ error: "Registration for this event is closed." }, { status: 409 })
  }
  if (!memberCountIsValid(event.team_format, members.length)) {
    return NextResponse.json(
      { error: "The number of team members does not match this event's registration format." },
      { status: 400 }
    )
  }
  if (event.team_format !== "individual" && !teamName) {
    return NextResponse.json({ error: "Enter a team name." }, { status: 400 })
  }

  const { data, error } = await supabase
    .from("event_registrations")
    .insert({
      event_id: eventId,
      auth_user_id: user.id,
      participant_name: leaderName,
      participant_email: user.email.toLowerCase(),
      participant_phone: participantPhone,
      team_name: teamName || null,
      leader_roll_number: leaderRollNumber,
      leader_department: leaderDepartment,
      leader_section: leaderSection,
      leader_year: leaderYear,
      organizer_notes: organizerNotes || null,
      team_members: members,
      status: "registered",
    })
    .select("id,reference_code")
    .single()

  if (error) {
    if (error.code === "23505") {
      const constraintDetails = `${error.message} ${error.details ?? ""}`
      if (
        constraintDetails.includes("event_registrations_event_user_key") ||
        constraintDetails.includes("event_registrations_event_email_key")
      ) {
        console.error(
          "[event registration] the database still has single-entry indexes; apply schema.sql."
        )
        return NextResponse.json(
          {
            error:
              "This database still limits one entry per account or email for this event. Ask an organizer to update the database schema.",
          },
          { status: 503 }
        )
      }
      console.error("[event registration] insert hit a unique constraint:", error.message)
      return NextResponse.json(
        {
          error:
            "The registration conflicted with an existing record. Please try again or contact the organizers.",
        },
        { status: 409 }
      )
    }
    if (error.code === "22023") {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }
    console.error("[event registration] Supabase insert failed:", error.message)
    return NextResponse.json({ error: "The registration could not be saved." }, { status: 500 })
  }

  return NextResponse.json({ id: data.id, referenceCode: data.reference_code }, {
    status: 201,
    headers: { "Cache-Control": "private, no-store" },
  })
}
