import { databaseErrorResponse, noStoreJson, withEventAdmin } from "@/lib/event-admin-api"
import { supabaseAdmin } from "@/lib/supabase-admin"
import type {
  AnalyticsData,
  CategoryPerformancePoint,
  DailyActivityPoint,
  DepartmentPerformancePoint,
  EventPerformancePoint,
  EventStatusPoint,
  MethodBreakdownPoint,
  MonthlyPerformancePoint,
  RecentPaymentPoint,
  StatusBreakdownPoint,
} from "@/lib/analytics"

const TIME_ZONE = "Asia/Kolkata"
const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const STATUS_LABELS: Record<string, string> = {
  success: "Success",
  failed: "Failed",
  expired: "Expired",
  not_required: "No payment required",
}
const EVENT_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  published: "Published",
  closed: "Closed",
  completed: "Completed",
}
const PAGE_SIZE = 1000
const MAX_ROWS = 50_000

type Relation<T> = T | T[] | null

type EventRow = {
  id: string
  title: string
  category: string
  status: string
  fee: number
  capacity: number
  event_date: string
  department_id: string
  created_at: string
  departments: Relation<{ name: string }>
}

type RegistrationRow = {
  id: string
  event_id: string
  status: string
  registered_at: string
  participant_name: string
  participant_email: string
}

type PaymentRow = {
  id: string
  registration_id: string
  amount: number
  status: string
  payment_provider: string | null
  payment_method: string | null
  created_at: string
  verified_at: string | null
}

type WinnerRow = { id: string; status: string }
type CertificateRow = { id: string; status: string }

function one<T>(value: Relation<T> | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

function istDateKey(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date)
}

function monthKeyOf(dateKey: string): string {
  return dateKey.slice(0, 7)
}

function titleCase(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

async function fetchAllRows<T>(table: string, select: string): Promise<{ rows: T[]; error: unknown }> {
  const rows: T[] = []
  for (let from = 0; from < MAX_ROWS; from += PAGE_SIZE) {
    const { data, error } = await supabaseAdmin
      .from(table)
      .select(select)
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1)
    if (error) return { rows, error }
    const batch = (data ?? []) as T[]
    rows.push(...batch)
    if (batch.length < PAGE_SIZE) break
  }
  return { rows, error: null }
}

export async function GET(request: Request) {
  return withEventAdmin(request, "admin analytics", async () => {
    const [eventsResult, registrationsResult, paymentsResult, winnersResult, certificatesResult] = await Promise.all([
      fetchAllRows<EventRow>(
        "events",
        "id,title,category,status,fee,capacity,event_date,department_id,created_at,departments(name)"
      ),
      fetchAllRows<RegistrationRow>(
        "event_registrations",
        "id,event_id,status,registered_at,participant_name,participant_email"
      ),
      fetchAllRows<PaymentRow>(
        "event_payments",
        "id,registration_id,amount,status,payment_provider,payment_method,created_at,verified_at"
      ),
      fetchAllRows<WinnerRow>("event_winners", "id,status"),
      fetchAllRows<CertificateRow>("event_certificates", "id,status"),
    ])

    for (const result of [eventsResult, registrationsResult, paymentsResult, winnersResult, certificatesResult]) {
      if (result.error) {
        return databaseErrorResponse(
          result.error as { code?: string | null; message?: string | null },
          "admin analytics"
        )
      }
    }

    const events = eventsResult.rows
    const registrations = registrationsResult.rows
    const payments = paymentsResult.rows.filter((payment) => payment.status !== "pending")
    const winners = winnersResult.rows
    const certificates = certificatesResult.rows

    const eventMap = new Map(events.map((event) => [event.id, event]))
    const registrationMap = new Map(registrations.map((registration) => [registration.id, registration]))
    const registrationEventMap = new Map(registrations.map((registration) => [registration.id, registration.event_id]))
    const departmentName = (event: EventRow) => one(event.departments)?.name ?? "Unassigned"

    const completedRegistrationIds = new Set(
      payments
        .filter((payment) => payment.status === "success" || payment.status === "not_required")
        .map((payment) => payment.registration_id)
    )
    const registeredRegistrations = registrations.filter(
      (registration) =>
        registration.status === "registered" && completedRegistrationIds.has(registration.id)
    )
    const cancelledRegistrations = registrations.filter((registration) => registration.status === "cancelled").length

    // ---- Payment totals ----
    const paymentsByStatus = new Map<string, { count: number; amount: number }>()
    let totalRevenue = 0
    let failedAmount = 0
    let paidPayments = 0
    let failedPayments = 0
    let expiredPayments = 0
    let notRequiredPayments = 0

    for (const payment of payments) {
      const amount = Number(payment.amount)
      const bucket = paymentsByStatus.get(payment.status) ?? { count: 0, amount: 0 }
      bucket.count += 1
      bucket.amount += amount
      paymentsByStatus.set(payment.status, bucket)

      if (payment.status === "success") {
        paidPayments += 1
        totalRevenue += amount
      } else if (payment.status === "failed") {
        failedPayments += 1
        failedAmount += amount
      } else if (payment.status === "expired") {
        expiredPayments += 1
        failedAmount += amount
      } else if (payment.status === "not_required") {
        notRequiredPayments += 1
      }
    }

    const paymentStatusBreakdown: StatusBreakdownPoint[] = [
      "success",
      "failed",
      "expired",
      "not_required",
    ].map((status) => ({
      status: STATUS_LABELS[status] ?? titleCase(status),
      count: paymentsByStatus.get(status)?.count ?? 0,
      amount: paymentsByStatus.get(status)?.amount ?? 0,
    }))

    // ---- Payment methods (successful payments only) ----
    const methodMap = new Map<string, { count: number; amount: number }>()
    for (const payment of payments) {
      if (payment.status !== "success") continue
      const rawMethod = payment.payment_method?.trim() || "Unspecified"
      const method = titleCase(rawMethod)
      const bucket = methodMap.get(method) ?? { count: 0, amount: 0 }
      bucket.count += 1
      bucket.amount += Number(payment.amount)
      methodMap.set(method, bucket)
    }
    const paymentMethodBreakdown: MethodBreakdownPoint[] = Array.from(methodMap.entries())
      .map(([method, value]) => ({ method, count: value.count, amount: value.amount }))
      .sort((a, b) => b.amount - a.amount)

    // ---- Event status ----
    const eventStatusMap = new Map<string, number>()
    for (const event of events) {
      eventStatusMap.set(event.status, (eventStatusMap.get(event.status) ?? 0) + 1)
    }
    const eventStatusBreakdown: EventStatusPoint[] = ["draft", "published", "closed", "completed"].map(
      (status) => ({
        status: EVENT_STATUS_LABELS[status] ?? titleCase(status),
        count: eventStatusMap.get(status) ?? 0,
      })
    )

    // ---- Revenue and completed registrations by event ----
    const eventRevenue = new Map<string, number>()
    for (const payment of payments) {
      const eventId = registrationEventMap.get(payment.registration_id)
      if (!eventId) continue
      const amount = Number(payment.amount)
      if (payment.status === "success") {
        eventRevenue.set(eventId, (eventRevenue.get(eventId) ?? 0) + amount)
      }
    }

    const eventRegCount = new Map<string, number>()
    for (const registration of registeredRegistrations) {
      eventRegCount.set(registration.event_id, (eventRegCount.get(registration.event_id) ?? 0) + 1)
    }

    const eventPerformance: EventPerformancePoint[] = events
      .map((event) => {
        const regCount = eventRegCount.get(event.id) ?? 0
        const capacity = Number(event.capacity) || 0
        return {
          id: event.id,
          title: event.title,
          department: departmentName(event),
          status: EVENT_STATUS_LABELS[event.status] ?? titleCase(event.status),
          fee: Number(event.fee),
          capacity,
          registrations: regCount,
          revenue: eventRevenue.get(event.id) ?? 0,
          fillRate: capacity > 0 ? Math.min(100, Math.round((regCount / capacity) * 100)) : 0,
        }
      })
      .sort((a, b) => b.registrations - a.registrations || b.revenue - a.revenue)

    // ---- Department performance ----
    const departmentMap = new Map<string, DepartmentPerformancePoint>()
    for (const event of events) {
      const name = departmentName(event)
      const entry =
        departmentMap.get(name) ??
        ({ department: name, events: 0, registrations: 0, revenue: 0 } satisfies DepartmentPerformancePoint)
      entry.events += 1
      departmentMap.set(name, entry)
    }
    for (const [eventId, count] of eventRegCount.entries()) {
      const event = eventMap.get(eventId)
      if (!event) continue
      const name = departmentName(event)
      const entry =
        departmentMap.get(name) ??
        ({ department: name, events: 0, registrations: 0, revenue: 0 } satisfies DepartmentPerformancePoint)
      entry.registrations += count
      departmentMap.set(name, entry)
    }
    for (const [eventId, amount] of eventRevenue.entries()) {
      const event = eventMap.get(eventId)
      if (!event) continue
      const name = departmentName(event)
      const entry =
        departmentMap.get(name) ??
        ({ department: name, events: 0, registrations: 0, revenue: 0 } satisfies DepartmentPerformancePoint)
      entry.revenue += amount
      departmentMap.set(name, entry)
    }
    const departmentPerformance = Array.from(departmentMap.values()).sort(
      (a, b) => b.registrations - a.registrations || b.revenue - a.revenue
    )

    // ---- Category performance ----
    const categoryMap = new Map<string, CategoryPerformancePoint>()
    for (const event of events) {
      const name = event.category?.trim() || "General"
      const entry =
        categoryMap.get(name) ?? ({ category: name, events: 0, registrations: 0, revenue: 0 } satisfies CategoryPerformancePoint)
      entry.events += 1
      categoryMap.set(name, entry)
    }
    for (const [eventId, count] of eventRegCount.entries()) {
      const event = eventMap.get(eventId)
      if (!event) continue
      const name = event.category?.trim() || "General"
      const entry =
        categoryMap.get(name) ?? ({ category: name, events: 0, registrations: 0, revenue: 0 } satisfies CategoryPerformancePoint)
      entry.registrations += count
      categoryMap.set(name, entry)
    }
    for (const [eventId, amount] of eventRevenue.entries()) {
      const event = eventMap.get(eventId)
      if (!event) continue
      const name = event.category?.trim() || "General"
      const entry =
        categoryMap.get(name) ?? ({ category: name, events: 0, registrations: 0, revenue: 0 } satisfies CategoryPerformancePoint)
      entry.revenue += amount
      categoryMap.set(name, entry)
    }
    const categoryPerformance = Array.from(categoryMap.values()).sort(
      (a, b) => b.registrations - a.registrations || b.revenue - a.revenue
    )

    // ---- Monthly performance (last 6 months, IST) ----
    const now = new Date()
    const todayKey = istDateKey(now)
    const [todayYear, todayMonthNumber, todayDay] = todayKey.split("-").map(Number)
    const todayMonth = todayMonthNumber - 1

    const monthKeys: { key: string; label: string }[] = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(Date.UTC(todayYear, todayMonth - i, 1))
      monthKeys.push({
        key: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`,
        label: `${MONTH_LABELS[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`,
      })
    }

    const monthlyReg = new Map<string, number>()
    for (const registration of registeredRegistrations) {
      const key = monthKeyOf(istDateKey(registration.registered_at))
      monthlyReg.set(key, (monthlyReg.get(key) ?? 0) + 1)
    }
    const monthlyRevenue = new Map<string, number>()
    for (const payment of payments) {
      const when = payment.status === "success" ? payment.verified_at ?? payment.created_at : payment.created_at
      const key = monthKeyOf(istDateKey(when))
      const amount = Number(payment.amount)
      if (payment.status === "success") {
        monthlyRevenue.set(key, (monthlyRevenue.get(key) ?? 0) + amount)
      }
    }
    const monthlyPerformance: MonthlyPerformancePoint[] = monthKeys.map(({ key, label }) => ({
      month: key,
      label,
      registrations: monthlyReg.get(key) ?? 0,
      revenue: monthlyRevenue.get(key) ?? 0,
    }))

    // ---- Daily activity (last 14 days, IST) ----
    const dailyReg = new Map<string, number>()
    for (const registration of registeredRegistrations) {
      const key = istDateKey(registration.registered_at)
      dailyReg.set(key, (dailyReg.get(key) ?? 0) + 1)
    }
    const dailyRevenue = new Map<string, number>()
    for (const payment of payments) {
      if (payment.status !== "success") continue
      const key = istDateKey(payment.verified_at ?? payment.created_at)
      dailyRevenue.set(key, (dailyRevenue.get(key) ?? 0) + Number(payment.amount))
    }
    const dailyActivity: DailyActivityPoint[] = []
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.UTC(todayYear, todayMonth, todayDay - i))
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`
      dailyActivity.push({
        date: key,
        label: `${String(d.getUTCDate()).padStart(2, "0")} ${MONTH_LABELS[d.getUTCMonth()]}`,
        registrations: dailyReg.get(key) ?? 0,
        revenue: dailyRevenue.get(key) ?? 0,
      })
    }

    // ---- Recent payments ----
    const recentPayments: RecentPaymentPoint[] = [...payments]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 8)
      .map((payment) => {
        const registration = registrationMap.get(payment.registration_id)
        const event = registration ? eventMap.get(registration.event_id) : undefined
        return {
          id: payment.id,
          participantName: registration?.participant_name ?? "Participant unavailable",
          eventTitle: event?.title ?? "Event unavailable",
          amount: Number(payment.amount),
          status: STATUS_LABELS[payment.status] ?? titleCase(payment.status),
          provider: payment.payment_provider === "cashfree" ? "Cashfree" : "Manual",
          method: payment.payment_method ? titleCase(payment.payment_method) : null,
          date: payment.created_at,
        }
      })

    // ---- KPI totals ----
    const statusCounts = new Map<string, number>()
    for (const event of events) statusCounts.set(event.status, (statusCounts.get(event.status) ?? 0) + 1)
    const totalCapacity = events.reduce((sum, event) => sum + (Number(event.capacity) || 0), 0)
    const paidableTotal = paidPayments + failedPayments + expiredPayments

    const data: AnalyticsData = {
      kpis: {
        totalEvents: events.length,
        publishedEvents: statusCounts.get("published") ?? 0,
        draftEvents: statusCounts.get("draft") ?? 0,
        closedEvents: statusCounts.get("closed") ?? 0,
        completedEvents: statusCounts.get("completed") ?? 0,
        totalRegistrations: registeredRegistrations.length,
        cancelledRegistrations,
        totalPayments: payments.length,
        paidPayments,
        failedPayments,
        expiredPayments,
        notRequiredPayments,
        totalRevenue,
        failedAmount,
        averageTicket: paidPayments > 0 ? totalRevenue / paidPayments : 0,
        paymentSuccessRate: paidableTotal > 0 ? Math.round((paidPayments / paidableTotal) * 1000) / 10 : 0,
        totalCapacity,
        seatsFilledPercent:
          totalCapacity > 0
            ? Math.min(100, Math.round((registeredRegistrations.length / totalCapacity) * 1000) / 10)
            : 0,
        totalWinners: winners.length,
        publishedWinners: winners.filter((winner) => winner.status === "published").length,
        publishedCertificates: certificates.filter((certificate) => certificate.status === "published").length,
      },
      monthlyPerformance,
      dailyActivity,
      paymentStatusBreakdown,
      paymentMethodBreakdown,
      eventStatusBreakdown,
      departmentPerformance,
      categoryPerformance,
      topEvents: eventPerformance.slice(0, 6),
      eventPerformance,
      recentPayments,
    }

    return noStoreJson(data)
  })
}
