import { NextResponse } from "next/server"
import { isValidDateOnly } from "@/lib/date-only"
import { databaseErrorResponse, noStoreJson, withEventAdmin } from "@/lib/event-admin-api"
import { supabaseAdmin } from "@/lib/supabase-admin"
import type { DashboardEvent, DashboardRegistration } from "@/lib/dashboard"
import type { EventStatus } from "@/lib/event-management"

const TIME_ZONE = "Asia/Kolkata"
const PAGE_SIZE = 1000
const MAX_PAYMENT_ROWS = 50_000
const EVENT_STATUSES: EventStatus[] = ["draft", "published", "closed", "completed"]

type Relation<T> = T | T[] | null
type EventRow = {
  id: string
  title: string
  venue: string
  event_date: string
  capacity: number
  status: EventStatus
  departments: Relation<{ name: string }>
}
type RegistrationRow = {
  id: string
  participant_name: string
  participant_email: string
  registered_at: string
  events: Relation<{ title: string }>
}
type RevenueResult = {
  amount: number
  payments: number
  error: { code?: string | null; message?: string | null } | null
}

function dateKeyInIST(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date)
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? ""
  return `${part("year")}-${part("month")}-${part("day")}`
}

function shiftDate(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number)
  const shifted = new Date(Date.UTC(year, month - 1, day + days))
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}-${String(shifted.getUTCDate()).padStart(2, "0")}`
}

function dateBounds(date: string) {
  const start = new Date(`${date}T00:00:00+05:30`)
  return {
    start: start.toISOString(),
    end: new Date(start.getTime() + 24 * 60 * 60 * 1000).toISOString(),
  }
}

function one<T>(value: Relation<T> | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

function toDashboardEvent(row: EventRow): DashboardEvent {
  return {
    id: row.id,
    title: row.title,
    departmentName: one(row.departments)?.name ?? "Department unavailable",
    venue: row.venue,
    eventDate: row.event_date,
    capacity: Number(row.capacity),
    status: row.status,
  }
}

function toDashboardRegistration(row: RegistrationRow): DashboardRegistration {
  return {
    id: row.id,
    participantName: row.participant_name,
    participantEmail: row.participant_email,
    eventTitle: one(row.events)?.title ?? "Event unavailable",
    registeredAt: row.registered_at,
  }
}

async function getEligibleRegistrations(date: string) {
  const { start, end } = dateBounds(date)
  const { data, error, count } = await supabaseAdmin
    .from("event_registrations")
    .select(
      "id,participant_name,participant_email,registered_at,events!inner(title),event_payments!inner(status)",
      { count: "exact" }
    )
    .eq("status", "registered")
    .in("event_payments.status", ["success", "not_required"])
    .gte("registered_at", start)
    .lt("registered_at", end)
    .order("registered_at", { ascending: false })
    .range(0, 7)

  return {
    count: count ?? 0,
    items: ((data ?? []) as RegistrationRow[]).map(toDashboardRegistration),
    error,
  }
}

async function getEligibleRegistrationCount(date: string) {
  const { start, end } = dateBounds(date)
  return supabaseAdmin
    .from("event_registrations")
    .select("id,event_payments!inner(status)", { count: "exact", head: true })
    .eq("status", "registered")
    .in("event_payments.status", ["success", "not_required"])
    .gte("registered_at", start)
    .lt("registered_at", end)
}

async function getSuccessfulRevenue(date: string): Promise<RevenueResult> {
  const { start, end } = dateBounds(date)
  let amount = 0
  let payments = 0

  for (let from = 0; from < MAX_PAYMENT_ROWS; from += PAGE_SIZE) {
    const { data, error, count } = await supabaseAdmin
      .from("event_payments")
      .select("id,amount", { count: "exact" })
      .eq("status", "success")
      .gte("verified_at", start)
      .lt("verified_at", end)
      .order("verified_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1)

    if (error) return { amount: 0, payments: 0, error }
    const batch = data ?? []
    payments = count ?? payments + batch.length
    amount += batch.reduce((sum, payment) => sum + Number(payment.amount), 0)
    if (batch.length < PAGE_SIZE || (count !== null && from + batch.length >= count)) {
      return { amount, payments, error: null }
    }
  }

  return {
    amount: 0,
    payments: 0,
    error: { code: "54000", message: `Dashboard revenue exceeded the ${MAX_PAYMENT_ROWS} row processing limit.` },
  }
}

async function getEventsForDate(date: string) {
  const { data, error, count } = await supabaseAdmin
    .from("events")
    .select("id,title,venue,event_date,capacity,status,departments(name)", { count: "exact" })
    .eq("event_date", date)
    .order("event_date", { ascending: true })
    .order("title", { ascending: true })
    .range(0, 7)

  return {
    count: count ?? 0,
    items: ((data ?? []) as EventRow[]).map(toDashboardEvent),
    error,
  }
}

async function getUpcomingEvents(date: string, through: string) {
  const { data, error, count } = await supabaseAdmin
    .from("events")
    .select("id,title,venue,event_date,capacity,status,departments(name)", { count: "exact" })
    .gt("event_date", date)
    .lte("event_date", through)
    .in("status", EVENT_STATUSES)
    .order("event_date", { ascending: true })
    .order("title", { ascending: true })
    .range(0, 7)

  return {
    count: count ?? 0,
    items: ((data ?? []) as EventRow[]).map(toDashboardEvent),
    error,
  }
}

export async function GET(request: Request) {
  return withEventAdmin(request, "admin dashboard", async () => {
    const params = new URL(request.url).searchParams
    const requestedDate = params.get("date")
    const date = requestedDate ?? dateKeyInIST(new Date())
    if (!isValidDateOnly(date)) {
      return NextResponse.json({ error: "Choose a valid dashboard date." }, { status: 400 })
    }

    const previousDate = shiftDate(date, -1)
    const upcomingThrough = shiftDate(date, 7)
    const [todayEvents, upcoming, todayRegistrations, previousRegistrations, todayRevenue, previousRevenue] =
      await Promise.all([
        getEventsForDate(date),
        getUpcomingEvents(date, upcomingThrough),
        getEligibleRegistrations(date),
        getEligibleRegistrationCount(previousDate),
        getSuccessfulRevenue(date),
        getSuccessfulRevenue(previousDate),
      ])

    const results = [
      todayEvents,
      upcoming,
      todayRegistrations,
      { error: previousRegistrations.error },
      { error: todayRevenue.error },
      { error: previousRevenue.error },
    ]
    for (const result of results) {
      if (result.error) {
        return databaseErrorResponse(
          result.error as { code?: string | null; message?: string | null },
          "admin dashboard"
        )
      }
    }

    return noStoreJson({
      date,
      previousDate,
      today: {
        registrations: todayRegistrations.count,
        revenue: todayRevenue.amount,
        successfulPayments: todayRevenue.payments,
        eventCount: todayEvents.count,
        events: todayEvents.items,
        recentRegistrations: todayRegistrations.items,
      },
      previousDay: {
        registrations: previousRegistrations.count ?? 0,
        revenue: previousRevenue.amount,
        successfulPayments: previousRevenue.payments,
      },
      upcoming: {
        eventCount: upcoming.count,
        events: upcoming.items,
      },
    })
  })
}
