import { NextResponse } from "next/server"
import {
  bodyText,
  databaseErrorResponse,
  isUuid,
  noStoreJson,
  readJsonObject,
  withEventAdmin,
} from "@/lib/event-admin-api"
import { validatePassword } from "@/lib/auth/password"
import { supabaseAdmin } from "@/lib/supabase-admin"
import type { Coordinator, CoordinatorEventOption, EventStatus } from "@/lib/event-management"

type Relation<T> = T | T[] | null
type CoordinatorRow = {
  id: string
  user_id: string
  full_name: string
  email: string
  created_at: string
}
type CoordinatorDetails = Pick<CoordinatorRow, "id" | "user_id" | "full_name" | "email">
type AssignmentRow = { coordinator_id: string; event_id: string }
type EventRow = {
  id: string
  title: string
  event_date: string
  status: EventStatus
  departments: Relation<{ name: string }>
}

function one<T>(relation: Relation<T>): T | null {
  return Array.isArray(relation) ? relation[0] ?? null : relation
}

function parseEventId(value: unknown): string | null {
  return typeof value === "string" && isUuid(value) ? value : null
}

async function validateEventId(eventId: string) {
  const { data, error } = await supabaseAdmin
    .from("events")
    .select("id")
    .eq("id", eventId)
    .maybeSingle()

  if (error) return { valid: false as const, response: databaseErrorResponse(error, "admin coordinators") }
  if (!data) {
    return {
      valid: false as const,
      response: NextResponse.json({ error: "The selected event no longer exists." }, { status: 400 }),
    }
  }
  return { valid: true as const }
}

async function removeCreatedCoordinator(coordinatorId: string, userId: string) {
  const { error: profileError } = await supabaseAdmin
    .from("coordinators")
    .delete()
    .eq("id", coordinatorId)
  if (profileError) {
    console.error("[admin coordinators] failed to roll back coordinator profile:", profileError.message)
  }

  const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(userId)
  if (authError) {
    console.error("[admin coordinators] failed to remove auth user after assignment failure:", authError.message)
  }
  return !profileError && !authError
}

async function restoreCoordinatorDetails(coordinator: CoordinatorDetails) {
  const [profileResult, authResult] = await Promise.all([
    supabaseAdmin
      .from("coordinators")
      .update({ full_name: coordinator.full_name, email: coordinator.email })
      .eq("id", coordinator.id),
    supabaseAdmin.auth.admin.updateUserById(coordinator.user_id, {
      email: coordinator.email,
      email_confirm: true,
      user_metadata: { role: "coordinator", full_name: coordinator.full_name },
    }),
  ])
  if (profileResult.error) {
    console.error("[admin coordinators] failed to restore coordinator profile:", profileResult.error.message)
  }
  if (authResult.error) {
    console.error("[admin coordinators] failed to restore coordinator auth account:", authResult.error.message)
  }
  return !profileResult.error && !authResult.error
}

async function confirmExistingCoordinatorAccounts(coordinators: CoordinatorRow[]) {
  const results = await Promise.all(coordinators.map(async (coordinator) => {
    const { data, error } = await supabaseAdmin.auth.admin.getUserById(coordinator.user_id)
    if (error || !data.user) {
      console.error("[admin coordinators] failed to load coordinator auth account:", error?.message ?? "No user returned")
      return false
    }
    if (data.user.email_confirmed_at) return true

    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(coordinator.user_id, {
      email_confirm: true,
    })
    if (updateError) {
      console.error("[admin coordinators] failed to enable coordinator sign-in:", updateError.message)
      return false
    }
    return true
  }))

  return results.every(Boolean)
}

export async function GET(request: Request) {
  return withEventAdmin(request, "admin coordinators", async () => {
    const [coordinatorsResult, assignmentsResult, eventsResult] = await Promise.all([
      supabaseAdmin
        .from("coordinators")
        .select("id,user_id,full_name,email,created_at")
        .order("full_name", { ascending: true }),
      supabaseAdmin
        .from("coordinator_events")
        .select("coordinator_id,event_id"),
      supabaseAdmin
        .from("events")
        .select("id,title,event_date,status,departments(name)")
        .order("event_date", { ascending: false })
        .order("title", { ascending: true }),
    ])

    if (coordinatorsResult.error) return databaseErrorResponse(coordinatorsResult.error, "admin coordinators")
    if (assignmentsResult.error) return databaseErrorResponse(assignmentsResult.error, "admin coordinators")
    if (eventsResult.error) return databaseErrorResponse(eventsResult.error, "admin coordinators")
    if (!(await confirmExistingCoordinatorAccounts((coordinatorsResult.data ?? []) as CoordinatorRow[]))) {
      return NextResponse.json(
        { error: "Could not enable sign-in for every coordinator account. Retry loading this page." },
        { status: 503 },
      )
    }

    const events: CoordinatorEventOption[] = ((eventsResult.data ?? []) as EventRow[]).map((event) => ({
      id: event.id,
      title: event.title,
      eventDate: event.event_date,
      status: event.status,
      departmentName: one(event.departments)?.name ?? "Department unavailable",
    }))
    const eventIdByCoordinator = new Map<string, string>()
    for (const assignment of (assignmentsResult.data ?? []) as AssignmentRow[]) {
      eventIdByCoordinator.set(assignment.coordinator_id, assignment.event_id)
    }

    const items: Coordinator[] = ((coordinatorsResult.data ?? []) as CoordinatorRow[]).map((coordinator) => ({
      id: coordinator.id,
      userId: coordinator.user_id,
      fullName: coordinator.full_name,
      email: coordinator.email,
      eventId: eventIdByCoordinator.get(coordinator.id) ?? null,
      createdAt: coordinator.created_at,
    }))
    return noStoreJson({ items, events })
  })
}

export async function POST(request: Request) {
  return withEventAdmin(request, "admin coordinators", async () => {
    const parsed = await readJsonObject(request, 8192)
    if (!parsed.ok) return parsed.response

    const fullName = bodyText(parsed.body, "name")
    const email = bodyText(parsed.body, "email").toLowerCase()
    const password = typeof parsed.body.password === "string" ? parsed.body.password : ""
    const eventId = parseEventId(parsed.body.eventId)

    if (!fullName || fullName.length > 160) {
      return NextResponse.json({ error: "Enter a coordinator name up to 160 characters." }, { status: 400 })
    }
    if (email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return NextResponse.json({ error: "Enter a valid coordinator email address." }, { status: 400 })
    }
    const passwordError = validatePassword(password)
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 })
    }
    if (!eventId) {
      return NextResponse.json({ error: "Select one valid event for this coordinator." }, { status: 400 })
    }

    const eventValidation = await validateEventId(eventId)
    if (!eventValidation.valid) return eventValidation.response

    const { data: createdUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { role: "coordinator", full_name: fullName },
    })

    if (authError) {
      console.error("[admin coordinators] auth user creation failed:", authError.message)
      const duplicateEmail = authError.code === "email_exists" || authError.code === "user_already_exists"
      return NextResponse.json(
        { error: duplicateEmail ? "An account already uses this email address." : "Could not create the coordinator login. Check the email and password requirements." },
        { status: duplicateEmail ? 409 : 400 },
      )
    }
    if (!createdUser.user) {
      console.error("[admin coordinators] auth user creation returned no user.")
      return NextResponse.json({ error: "Could not create the coordinator login." }, { status: 500 })
    }

    const { data: coordinator, error: profileError } = await supabaseAdmin
      .from("coordinators")
      .insert({
        user_id: createdUser.user.id,
        full_name: fullName,
        email,
      })
      .select("id,user_id,full_name,email,created_at")
      .single()

    if (profileError || !coordinator) {
      const { error: cleanupError } = await supabaseAdmin.auth.admin.deleteUser(createdUser.user.id)
      if (cleanupError) {
        console.error("[admin coordinators] failed to remove auth user after profile creation failed:", cleanupError.message)
        return NextResponse.json(
          { error: "The coordinator profile could not be saved and its login could not be rolled back. Contact support before retrying." },
          { status: 500 },
        )
      }
      if (profileError) return databaseErrorResponse(profileError, "admin coordinators")
      return NextResponse.json({ error: "Could not save the coordinator profile." }, { status: 500 })
    }

    const { error: assignmentError } = await supabaseAdmin.rpc("set_coordinator_event_assignments", {
      p_coordinator_id: coordinator.id,
      p_event_id: eventId,
    })
    if (assignmentError) {
      const rolledBack = await removeCreatedCoordinator(coordinator.id, createdUser.user.id)
      if (!rolledBack) {
        return NextResponse.json(
          { error: "Event assignment failed and the new account could not be fully rolled back. Contact support before retrying." },
          { status: 500 },
        )
      }
      return databaseErrorResponse(assignmentError, "admin coordinator event assignment")
    }

    return noStoreJson({
      item: {
        id: coordinator.id,
        userId: coordinator.user_id,
        fullName: coordinator.full_name,
        email: coordinator.email,
        eventId,
        createdAt: coordinator.created_at,
      } satisfies Coordinator,
    }, 201)
  })
}

export async function PATCH(request: Request) {
  return withEventAdmin(request, "admin coordinator update", async () => {
    const parsed = await readJsonObject(request, 8192)
    if (!parsed.ok) return parsed.response

    const coordinatorId = bodyText(parsed.body, "coordinatorId")
    const fullName = bodyText(parsed.body, "name")
    const email = bodyText(parsed.body, "email").toLowerCase()
    const eventId = parseEventId(parsed.body.eventId)
    if (!isUuid(coordinatorId)) {
      return NextResponse.json({ error: "Choose a valid coordinator." }, { status: 400 })
    }
    if (!fullName || fullName.length > 160) {
      return NextResponse.json({ error: "Enter a coordinator name up to 160 characters." }, { status: 400 })
    }
    if (email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return NextResponse.json({ error: "Enter a valid coordinator email address." }, { status: 400 })
    }
    if (!eventId) {
      return NextResponse.json({ error: "Choose one valid event for this coordinator." }, { status: 400 })
    }

    const { data: coordinator, error: coordinatorError } = await supabaseAdmin
      .from("coordinators")
      .select("id,user_id,full_name,email")
      .eq("id", coordinatorId)
      .maybeSingle()
    if (coordinatorError) return databaseErrorResponse(coordinatorError, "admin coordinator update")
    if (!coordinator) return NextResponse.json({ error: "Coordinator not found." }, { status: 404 })

    const eventValidation = await validateEventId(eventId)
    if (!eventValidation.valid) return eventValidation.response

    const { error: authUpdateError } = await supabaseAdmin.auth.admin.updateUserById(coordinator.user_id, {
      email,
      email_confirm: true,
      user_metadata: { role: "coordinator", full_name: fullName },
    })
    if (authUpdateError) {
      console.error("[admin coordinators] failed to update coordinator auth account:", authUpdateError.message)
      return NextResponse.json(
        { error: "Could not update the coordinator login. The email may already belong to another account." },
        { status: 409 },
      )
    }

    const { error: profileUpdateError } = await supabaseAdmin
      .from("coordinators")
      .update({ full_name: fullName, email })
      .eq("id", coordinatorId)
    if (profileUpdateError) {
      const restored = await restoreCoordinatorDetails(coordinator)
      if (!restored) {
        return NextResponse.json(
          { error: "The coordinator profile update failed and could not be fully rolled back. Contact support." },
          { status: 500 },
        )
      }
      return databaseErrorResponse(profileUpdateError, "admin coordinator update")
    }

    const { error: assignmentError } = await supabaseAdmin.rpc("set_coordinator_event_assignments", {
      p_coordinator_id: coordinatorId,
      p_event_id: eventId,
    })
    if (assignmentError) {
      const restored = await restoreCoordinatorDetails(coordinator)
      if (!restored) {
        return NextResponse.json(
          { error: "The event assignment failed and the coordinator update could not be fully rolled back. Contact support." },
          { status: 500 },
        )
      }
      return databaseErrorResponse(assignmentError, "admin coordinator update")
    }
    return noStoreJson({ success: true })
  })
}

export async function DELETE(request: Request) {
  return withEventAdmin(request, "admin coordinator removal", async () => {
    const parsed = await readJsonObject(request, 4096)
    if (!parsed.ok) return parsed.response

    const coordinatorId = bodyText(parsed.body, "coordinatorId")
    if (!isUuid(coordinatorId)) {
      return NextResponse.json({ error: "Choose a valid coordinator." }, { status: 400 })
    }

    const { data: coordinator, error: coordinatorError } = await supabaseAdmin
      .from("coordinators")
      .select("id,user_id")
      .eq("id", coordinatorId)
      .maybeSingle()
    if (coordinatorError) return databaseErrorResponse(coordinatorError, "admin coordinator removal")
    if (!coordinator) return NextResponse.json({ error: "Coordinator not found." }, { status: 404 })

    const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(coordinator.user_id)
    if (authError) {
      console.error("[admin coordinators] auth account removal failed:", authError.message)
      return NextResponse.json({ error: "Could not remove the coordinator login. The profile was left unchanged." }, { status: 500 })
    }

    const { error: profileError } = await supabaseAdmin
      .from("coordinators")
      .delete()
      .eq("id", coordinatorId)
    if (profileError) {
      console.error("[admin coordinators] coordinator profile cleanup after auth deletion failed:", profileError.message)
      return NextResponse.json(
        { error: "The login was removed, but the coordinator profile could not be cleaned up. Contact support." },
        { status: 500 },
      )
    }

    return noStoreJson({ success: true })
  })
}
