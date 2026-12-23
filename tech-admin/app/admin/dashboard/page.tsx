"use client"

import Link from "next/link"
import { useState } from "react"
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CircleDollarSign,
  Clock3,
  Plus,
  RefreshCw,
  UsersRound,
} from "lucide-react"
import { AdminPageHeader, StatusBadge } from "@/components/admin/event-admin-ui"
import { LoadingIndicator } from "@/components/ui/loading-indicator"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useAdminApi } from "@/lib/admin-api-client"
import type { DashboardData } from "@/lib/dashboard"

function todayInIST() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date())
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? ""
  return `${part("year")}-${part("month")}-${part("day")}`
}

function displayDate(value: string) {
  const date = new Date(`${value}T12:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  })
}

function displayTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
  })
}

function formatINR(value: number) {
  return `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`
}

function changeText(current: number, previous: number, formatter: (value: number) => string) {
  const difference = current - previous
  if (difference === 0) return "Same as yesterday"
  const prefix = difference > 0 ? "+" : "−"
  return `${prefix}${formatter(Math.abs(difference))} vs yesterday`
}

function MetricCard({
  href,
  title,
  value,
  detail,
  icon,
}: {
  href: string
  title: string
  value: string
  detail: string
  icon: React.ReactNode
}) {
  return (
    <Link href={href} className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <Card className="h-full transition-colors hover:border-primary/40">
        <CardContent className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</p>
            <p className="mt-2 text-2xl font-bold tracking-tight">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
          </div>
          <span className="shrink-0 rounded-lg bg-primary/10 p-2 text-primary">{icon}</span>
        </CardContent>
      </Card>
    </Link>
  )
}

export default function EventDashboardPage() {
  const today = todayInIST()
  const [selectedDate, setSelectedDate] = useState(today)
  const { data, loading, error, refresh } = useAdminApi<DashboardData>(
    `/api/admin/dashboard?date=${encodeURIComponent(selectedDate)}`
  )
  const isSelectedToday = selectedDate === today

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Overview"
        description={`${isSelectedToday ? "Today's snapshot" : "Daily snapshot"} · ${displayDate(selectedDate)}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {!isSelectedToday && <Button variant="outline" onClick={() => setSelectedDate(today)}>Today</Button>}
            <Input
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              aria-label="Choose overview date"
              className="w-40"
            />
            <Button variant="outline" className="gap-2" onClick={refresh} disabled={loading}>
              <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Link href="/admin/events/new">
              <Button className="gap-2"><Plus className="size-4" /> Create event</Button>
            </Link>
          </div>
        }
      />

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 p-4 text-sm text-destructive">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={refresh}>Retry</Button>
        </div>
      )}

      <section aria-label="Selected day summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          href="/admin/registrations"
          title="Completed registrations"
          value={data ? data.today.registrations.toLocaleString("en-IN") : "—"}
          detail={data ? changeText(data.today.registrations, data.previousDay.registrations, (value) => value.toLocaleString("en-IN")) : "Paid or fee-waived"}
          icon={<UsersRound className="size-4" />}
        />
        <MetricCard
          href="/admin/payments"
          title="Revenue collected"
          value={data ? formatINR(data.today.revenue) : "—"}
          detail={data ? `${data.today.successfulPayments.toLocaleString("en-IN")} successful payments · ${changeText(data.today.revenue, data.previousDay.revenue, formatINR)}` : "Successful payments"}
          icon={<CircleDollarSign className="size-4" />}
        />
        <MetricCard
          href="/admin/events"
          title="Events scheduled"
          value={data ? data.today.eventCount.toLocaleString("en-IN") : "—"}
          detail={data ? `${data.today.events.length} shown for this date` : "For the selected date"}
          icon={<CalendarDays className="size-4" />}
        />
        <MetricCard
          href="/admin/events"
          title="Coming up · 7 days"
          value={data ? data.upcoming.eventCount.toLocaleString("en-IN") : "—"}
          detail="Events after the selected date"
          icon={<Clock3 className="size-4" />}
        />
      </section>

      {loading && !data ? (
        <LoadingIndicator label="Loading today's overview..." />
      ) : (
        <>
          <div className="grid gap-5 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>Events on {isSelectedToday ? "today" : displayDate(selectedDate)}</CardTitle>
                  <CardDescription>Where the team needs to focus for this date.</CardDescription>
                </div>
                <Link href="/admin/events"><Button variant="outline" size="sm">All events</Button></Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {!data?.today.events.length ? (
                  <div className="rounded-lg border border-dashed p-6 text-center">
                    <p className="text-sm font-medium">No events scheduled for this date.</p>
                    <Link href="/admin/events/new" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                      Create an event <ArrowRight className="size-4" />
                    </Link>
                  </div>
                ) : data.today.events.map((event) => (
                  <div key={event.id} className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/admin/events/${event.id}/edit`} className="truncate text-sm font-semibold hover:text-primary">
                          {event.title}
                        </Link>
                        <StatusBadge status={event.status} />
                      </div>
                      <p className="mt-1 truncate text-xs text-muted-foreground">{event.departmentName} · {event.venue}</p>
                    </div>
                    <div className="flex items-center justify-between gap-4 text-xs text-muted-foreground sm:justify-end">
                      <span>Capacity {event.capacity.toLocaleString("en-IN")}</span>
                      <Link href={`/admin/events/${event.id}/edit`} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                        Open <ArrowRight className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Day at a glance</CardTitle>
                <CardDescription>Key activity compared with the previous day.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-muted-foreground">Completed registrations</span>
                  <span className="font-semibold tabular-nums">{data?.today.registrations.toLocaleString("en-IN") ?? "—"}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-muted-foreground">Successful payments</span>
                  <span className="font-semibold tabular-nums">{data?.today.successfulPayments.toLocaleString("en-IN") ?? "—"}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-muted-foreground">Collected today</span>
                  <span className="font-semibold tabular-nums">{data ? formatINR(data.today.revenue) : "—"}</span>
                </div>
                <div className="border-t pt-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Quick actions</p>
                  <div className="mt-3 grid gap-2">
                    <Link href="/admin/registrations"><Button variant="outline" className="w-full justify-between">Review registrations <ArrowRight className="size-4" /></Button></Link>
                    <Link href="/admin/payments"><Button variant="outline" className="w-full justify-between">Review payments <ArrowRight className="size-4" /></Button></Link>
                    <Link href="/admin/winners"><Button variant="outline" className="w-full justify-between">Manage winners <ArrowRight className="size-4" /></Button></Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>Completed registrations</CardTitle>
                  <CardDescription>Paid and fee-waived registrations submitted on this date.</CardDescription>
                </div>
                <Link href="/admin/registrations"><Button variant="outline" size="sm">View all</Button></Link>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                {!data?.today.recentRegistrations.length ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">No completed registrations for this date yet.</p>
                ) : (
                  <table className="w-full min-w-[520px] text-left text-sm">
                    <thead className="border-b text-xs text-muted-foreground">
                      <tr>
                        <th className="pb-3 font-medium">Participant</th>
                        <th className="pb-3 font-medium">Event</th>
                        <th className="pb-3 text-right font-medium">Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.today.recentRegistrations.map((registration) => (
                        <tr key={registration.id} className="border-b last:border-0">
                          <td className="py-3">
                            <p className="font-medium">{registration.participantName}</p>
                            <p className="text-xs text-muted-foreground">{registration.participantEmail}</p>
                          </td>
                          <td className="max-w-56 truncate py-3 text-muted-foreground">{registration.eventTitle}</td>
                          <td className="whitespace-nowrap py-3 text-right text-muted-foreground">{displayTime(registration.registeredAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Coming up next</CardTitle>
                <CardDescription>Events scheduled in the next 7 days.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {!data?.upcoming.events.length ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">No upcoming events in this window.</p>
                ) : data.upcoming.events.map((event) => (
                  <Link
                    key={event.id}
                    href={`/admin/events/${event.id}/edit`}
                    className="flex items-start justify-between gap-3 rounded-lg border border-transparent p-2 transition-colors hover:border-border hover:bg-muted/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{event.title}</p>
                      <p className="mt-1 truncate text-xs text-muted-foreground">{event.departmentName} · {event.venue}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{displayDate(event.eventDate)}</p>
                    </div>
                    <StatusBadge status={event.status} />
                  </Link>
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {data && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          {data.today.registrations >= data.previousDay.registrations
            ? <ArrowUpRight className="size-3.5" />
            : <ArrowDownRight className="size-3.5" />}
          Compared with {displayDate(data.previousDate)}
        </p>
      )}
    </div>
  )
}
