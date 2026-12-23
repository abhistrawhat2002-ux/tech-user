"use client"

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import {
  Activity,
  Award,
  CalendarDays,
  CircleDollarSign,
  IndianRupee,
  RefreshCw,
  TrendingUp,
  Trophy,
  UsersRound,
} from "lucide-react"
import { AdminPageHeader, StatusBadge } from "@/components/admin/event-admin-ui"
import { LoadingIndicator } from "@/components/ui/loading-indicator"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAdminApi } from "@/lib/admin-api-client"
import { axisStyle, gridStyle, tooltipStyle } from "@/lib/chart-theme"
import type { AnalyticsData } from "@/lib/analytics"

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
]

function formatINR(value: number, decimals = 0) {
  return `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: decimals })}`
}

function compactINR(value: number) {
  if (value >= 10_000_000) return `₹${(value / 10_000_000).toFixed(1)}Cr`
  if (value >= 100_000) return `₹${(value / 100_000).toFixed(1)}L`
  if (value >= 1_000) return `₹${(value / 1_000).toFixed(0)}k`
  return `₹${value}`
}

function formatDateTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })
}

function statusColor(items: readonly { status: string }[], status: string) {
  const index = items.findIndex((item) => item.status === status)
  return CHART_COLORS[(index < 0 ? 0 : index) % CHART_COLORS.length]
}

function KpiCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string
  value: string
  hint: string
  icon: React.ReactNode
}) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight">{value}</p>
          <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
        </div>
        <span className="shrink-0 rounded-lg bg-muted p-2 text-muted-foreground">{icon}</span>
      </CardContent>
    </Card>
  )
}

function ChartEmpty({ label }: { label: string }) {
  return (
    <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">{label}</div>
  )
}

export default function AnalyticsPage() {
  const { data, loading, error, refresh } = useAdminApi<AnalyticsData>("/api/admin/analytics")

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <AdminPageHeader title="Analytics" description="Review event registrations and payment performance." />
        <LoadingIndicator label="Loading analytics..." />
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="space-y-6">
        <AdminPageHeader title="Analytics" description="Review event registrations and payment performance." />
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 p-4 text-sm text-destructive">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={refresh}>Retry</Button>
        </div>
      </div>
    )
  }

  if (!data) return null

  const { kpis } = data
  const hasMonthly = data.monthlyPerformance.some((point) => point.registrations > 0 || point.revenue > 0)
  const hasDaily = data.dailyActivity.some((point) => point.registrations > 0 || point.revenue > 0)
  const hasDepartments = data.departmentPerformance.length > 0
  const hasEvents = data.eventPerformance.length > 0
  const hasStatus = data.paymentStatusBreakdown.some((point) => point.count > 0)
  const hasMethods = data.paymentMethodBreakdown.length > 0
  const hasEventStatus = data.eventStatusBreakdown.some((point) => point.count > 0)
  const hasCategories = data.categoryPerformance.length > 0

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Analytics"
        description="Live registration, revenue, and payment performance across all events."
        action={
          <Button variant="outline" className="gap-2" onClick={refresh} disabled={loading}>
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
        }
      />

      {error && (
        <div role="alert" className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive">
          {error} <Button variant="link" className="h-auto p-0" onClick={refresh}>Retry</Button>
        </div>
      )}

      {/* KPI cards */}
      <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Revenue collected"
          value={formatINR(kpis.totalRevenue)}
          hint={`${kpis.paidPayments.toLocaleString()} successful payments`}
          icon={<IndianRupee className="size-4" />}
        />
        <KpiCard
          label="Certificates issued"
          value={kpis.publishedCertificates.toLocaleString()}
          hint="Published participation and winner certificates"
          icon={<Award className="size-4" />}
        />
        <KpiCard
          label="Registrations"
          value={kpis.totalRegistrations.toLocaleString()}
          hint={`${kpis.cancelledRegistrations.toLocaleString()} cancelled`}
          icon={<UsersRound className="size-4" />}
        />
        <KpiCard
          label="Events"
          value={kpis.totalEvents.toLocaleString()}
          hint={`${kpis.publishedEvents} published · ${kpis.completedEvents} completed`}
          icon={<CalendarDays className="size-4" />}
        />
        <KpiCard
          label="Average ticket"
          value={formatINR(kpis.averageTicket)}
          hint="Average successful payment"
          icon={<CircleDollarSign className="size-4" />}
        />
        <KpiCard
          label="Payment success rate"
          value={`${kpis.paymentSuccessRate}%`}
          hint="Share of paid attempts completed successfully"
          icon={<TrendingUp className="size-4" />}
        />
        <KpiCard
          label="Seats filled"
          value={`${kpis.seatsFilledPercent}%`}
          hint={`${kpis.totalRegistrations.toLocaleString()} of ${kpis.totalCapacity.toLocaleString()} seats`}
          icon={<Activity className="size-4" />}
        />
        <KpiCard
          label="Winners"
          value={kpis.totalWinners.toLocaleString()}
          hint={`${kpis.publishedWinners} published`}
          icon={<Trophy className="size-4" />}
        />
      </section>

      {/* Revenue and registration trends */}
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Revenue trend</CardTitle>
            <CardDescription>Successful payment revenue over the last 6 months.</CardDescription>
          </CardHeader>
          <CardContent>
            {hasMonthly ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthlyPerformance} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid {...gridStyle} vertical={false} />
                    <XAxis dataKey="label" tick={axisStyle} tickLine={false} axisLine={false} />
                    <YAxis tick={axisStyle} tickLine={false} axisLine={false} tickFormatter={(value) => compactINR(Number(value))} width={56} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      labelStyle={{ color: "var(--card-foreground)" }}
                      formatter={(value) => [formatINR(Number(value)), "Collected"]}
                    />
                    <Bar dataKey="revenue" name="Collected" fill="var(--chart-1)" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <ChartEmpty label="No payment data yet." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Monthly registrations</CardTitle>
            <CardDescription>New event registrations over the last 6 months.</CardDescription>
          </CardHeader>
          <CardContent>
            {hasMonthly ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthlyPerformance} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid {...gridStyle} vertical={false} />
                    <XAxis dataKey="label" tick={axisStyle} tickLine={false} axisLine={false} />
                    <YAxis tick={axisStyle} tickLine={false} axisLine={false} allowDecimals={false} width={36} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      labelStyle={{ color: "var(--card-foreground)" }}
                      formatter={(value) => [Number(value).toLocaleString("en-IN"), "Registrations"]}
                    />
                    <Bar dataKey="registrations" name="Registrations" fill="var(--chart-2)" radius={[6, 6, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <ChartEmpty label="No registration data yet." />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Daily activity and payment status */}
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Daily activity</CardTitle>
            <CardDescription>Registrations and collected revenue over the last 14 days.</CardDescription>
          </CardHeader>
          <CardContent>
            {hasDaily ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.dailyActivity} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="analyticsRegistrations" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--chart-2)" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="var(--chart-2)" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="analyticsRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid {...gridStyle} vertical={false} />
                    <XAxis dataKey="label" tick={axisStyle} tickLine={false} axisLine={false} />
                    <YAxis yAxisId="registrations" tick={axisStyle} tickLine={false} axisLine={false} allowDecimals={false} width={32} />
                    <YAxis yAxisId="revenue" orientation="right" tick={axisStyle} tickLine={false} axisLine={false} tickFormatter={(value) => compactINR(Number(value))} width={56} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      labelStyle={{ color: "var(--card-foreground)" }}
                      formatter={(value, name) =>
                        name === "revenue"
                          ? [formatINR(Number(value)), "Revenue"]
                          : [Number(value).toLocaleString("en-IN"), "Registrations"]
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Area
                      yAxisId="revenue"
                      type="monotone"
                      dataKey="revenue"
                      name="Revenue"
                      stroke="var(--chart-1)"
                      fill="url(#analyticsRevenue)"
                      strokeWidth={2}
                    />
                    <Area
                      yAxisId="registrations"
                      type="monotone"
                      dataKey="registrations"
                      name="Registrations"
                      stroke="var(--chart-2)"
                      fill="url(#analyticsRegistrations)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <ChartEmpty label="No activity in the last 14 days." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment status</CardTitle>
            <CardDescription>Settled, failed, expired, and fee-waived payment records.</CardDescription>
          </CardHeader>
          <CardContent>
            {hasStatus ? (
              <div className="flex flex-col items-center gap-4">
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.paymentStatusBreakdown.filter((item) => item.count > 0)}
                        dataKey="count"
                        nameKey="status"
                        innerRadius={48}
                        outerRadius={82}
                        paddingAngle={2}
                      >
                        {data.paymentStatusBreakdown
                          .filter((item) => item.count > 0)
                          .map((item) => (
                            <Cell key={item.status} fill={statusColor(data.paymentStatusBreakdown, item.status)} />
                          ))}
                      </Pie>
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(value, name) => [`${Number(value).toLocaleString("en-IN")} payments`, String(name)]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="grid w-full gap-2 text-sm">
                  {data.paymentStatusBreakdown.map((item) => (
                    <li key={item.status} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2">
                        <span
                          className="size-2.5 rounded-full"
                          style={{ backgroundColor: statusColor(data.paymentStatusBreakdown, item.status) }}
                        />
                        {item.status}
                      </span>
                      <span className="text-muted-foreground">
                        {item.count.toLocaleString("en-IN")} · {formatINR(item.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <ChartEmpty label="No payment records yet." />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Departments and events */}
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Department performance</CardTitle>
            <CardDescription>Registrations and collected revenue by department.</CardDescription>
          </CardHeader>
          <CardContent>
            {hasDepartments ? (
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-medium text-muted-foreground">Registrations</p>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.departmentPerformance.slice(0, 8)} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 4 }}>
                        <CartesianGrid {...gridStyle} horizontal={false} />
                        <XAxis type="number" tick={axisStyle} tickLine={false} axisLine={false} allowDecimals={false} />
                        <YAxis type="category" dataKey="department" tick={axisStyle} tickLine={false} axisLine={false} width={90} />
                        <Tooltip
                          contentStyle={tooltipStyle}
                          labelStyle={{ color: "var(--card-foreground)" }}
                          formatter={(value) => [Number(value).toLocaleString("en-IN"), "Registrations"]}
                        />
                        <Bar dataKey="registrations" name="Registrations" fill="var(--chart-1)" radius={[0, 6, 6, 0]} maxBarSize={18} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs font-medium text-muted-foreground">Collected revenue</p>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.departmentPerformance.slice(0, 8)} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 4 }}>
                        <CartesianGrid {...gridStyle} horizontal={false} />
                        <XAxis type="number" tick={axisStyle} tickLine={false} axisLine={false} tickFormatter={(value) => compactINR(Number(value))} />
                        <YAxis type="category" dataKey="department" tick={axisStyle} tickLine={false} axisLine={false} width={90} />
                        <Tooltip
                          contentStyle={tooltipStyle}
                          labelStyle={{ color: "var(--card-foreground)" }}
                          formatter={(value) => [formatINR(Number(value)), "Revenue"]}
                        />
                        <Bar dataKey="revenue" name="Revenue" fill="var(--chart-2)" radius={[0, 6, 6, 0]} maxBarSize={18} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            ) : (
              <ChartEmpty label="No department data yet." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top events by revenue</CardTitle>
            <CardDescription>Collected revenue for the leading events.</CardDescription>
          </CardHeader>
          <CardContent>
            {hasEvents ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={[...data.eventPerformance].sort((a, b) => b.revenue - a.revenue).slice(0, 8)}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid {...gridStyle} horizontal={false} />
                    <XAxis type="number" tick={axisStyle} tickLine={false} axisLine={false} tickFormatter={(value) => compactINR(Number(value))} />
                    <YAxis
                      type="category"
                      dataKey="title"
                      tick={axisStyle}
                      tickLine={false}
                      axisLine={false}
                      width={120}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      labelStyle={{ color: "var(--card-foreground)" }}
                      formatter={(value) => [formatINR(Number(value)), "Revenue"]}
                    />
                    <Bar dataKey="revenue" name="Revenue" fill="var(--chart-3)" radius={[0, 6, 6, 0]} maxBarSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <ChartEmpty label="No event data yet." />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Status, methods, categories */}
      <div className="grid gap-6 xl:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Events by status</CardTitle>
            <CardDescription>Distribution of event lifecycle states.</CardDescription>
          </CardHeader>
          <CardContent>
            {hasEventStatus ? (
              <div className="flex flex-col items-center gap-4">
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.eventStatusBreakdown.filter((item) => item.count > 0)}
                        dataKey="count"
                        nameKey="status"
                        innerRadius={40}
                        outerRadius={70}
                        paddingAngle={2}
                      >
                        {data.eventStatusBreakdown
                          .filter((item) => item.count > 0)
                          .map((item) => (
                            <Cell key={item.status} fill={statusColor(data.eventStatusBreakdown, item.status)} />
                          ))}
                      </Pie>
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(value, name) => [`${Number(value).toLocaleString("en-IN")} events`, String(name)]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="grid w-full gap-2 text-sm">
                  {data.eventStatusBreakdown.map((item) => (
                    <li key={item.status} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2">
                        <span
                          className="size-2.5 rounded-full"
                          style={{ backgroundColor: statusColor(data.eventStatusBreakdown, item.status) }}
                        />
                        {item.status}
                      </span>
                      <span className="text-muted-foreground">{item.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <ChartEmpty label="No events yet." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment methods</CardTitle>
            <CardDescription>Successful payments grouped by method.</CardDescription>
          </CardHeader>
          <CardContent>
            {hasMethods ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={data.paymentMethodBreakdown.slice(0, 7)} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid {...gridStyle} vertical={false} />
                    <XAxis dataKey="method" tick={axisStyle} tickLine={false} axisLine={false} interval={0} angle={-18} textAnchor="end" height={54} />
                    <YAxis yAxisId="count" tick={axisStyle} tickLine={false} axisLine={false} allowDecimals={false} width={32} />
                    <YAxis yAxisId="amount" orientation="right" tick={axisStyle} tickLine={false} axisLine={false} tickFormatter={(value) => compactINR(Number(value))} width={56} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      labelStyle={{ color: "var(--card-foreground)" }}
                      formatter={(value, name) =>
                        name === "amount" || name === "Revenue"
                          ? [formatINR(Number(value)), "Revenue"]
                          : [Number(value).toLocaleString("en-IN"), "Payments"]
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar yAxisId="count" dataKey="count" name="Payments" fill="var(--chart-4)" radius={[6, 6, 0, 0]} maxBarSize={40} />
                    <Line yAxisId="amount" type="monotone" dataKey="amount" name="Revenue" stroke="var(--chart-2)" strokeWidth={2} dot={{ r: 3 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <ChartEmpty label="No successful payments yet." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Event categories</CardTitle>
            <CardDescription>Registrations by event category.</CardDescription>
          </CardHeader>
          <CardContent>
            {hasCategories ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.categoryPerformance.slice(0, 7)}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid {...gridStyle} horizontal={false} />
                    <XAxis type="number" tick={axisStyle} tickLine={false} axisLine={false} allowDecimals={false} />
                    <YAxis type="category" dataKey="category" tick={axisStyle} tickLine={false} axisLine={false} width={92} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      labelStyle={{ color: "var(--card-foreground)" }}
                      formatter={(value) => [Number(value).toLocaleString("en-IN"), "Registrations"]}
                    />
                    <Bar dataKey="registrations" name="Registrations" fill="var(--chart-5)" radius={[0, 6, 6, 0]} maxBarSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <ChartEmpty label="No category data yet." />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Event performance and recent payments */}
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Event performance</CardTitle>
            <CardDescription>Capacity usage, registrations, and revenue per event.</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {hasEvents ? (
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="border-b text-xs text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Event</th>
                    <th className="py-2 pr-3 font-medium">Registrations</th>
                    <th className="py-2 pr-3 font-medium">Capacity</th>
                    <th className="py-2 text-right font-medium">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {data.eventPerformance.slice(0, 10).map((event) => (
                    <tr key={event.id} className="border-b last:border-0">
                      <td className="py-3 pr-3">
                        <p className="font-medium">{event.title}</p>
                        <p className="text-xs text-muted-foreground">{event.department}</p>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2">
                          <span className="tabular-nums">{event.registrations}</span>
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${event.fillRate}%` }}
                            />
                          </div>
                          <span className="text-xs text-muted-foreground">{event.fillRate}%</span>
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-muted-foreground">{event.capacity.toLocaleString("en-IN")}</td>
                      <td className="py-3 text-right font-medium">{formatINR(event.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <ChartEmpty label="No events yet." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent payments</CardTitle>
            <CardDescription>The latest resolved payment records across all events.</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {data.recentPayments.length > 0 ? (
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="border-b text-xs text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Participant</th>
                    <th className="py-2 pr-3 font-medium">Event</th>
                    <th className="py-2 pr-3 font-medium">Amount</th>
                    <th className="py-2 pr-3 font-medium">Method</th>
                    <th className="py-2 pr-3 font-medium">Status</th>
                    <th className="py-2 text-right font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentPayments.map((payment) => (
                    <tr key={payment.id} className="border-b last:border-0">
                      <td className="py-3 pr-3 font-medium">{payment.participantName}</td>
                      <td className="max-w-40 truncate py-3 pr-3 text-muted-foreground">{payment.eventTitle}</td>
                      <td className="whitespace-nowrap py-3 pr-3 font-medium">{formatINR(payment.amount)}</td>
                      <td className="py-3 pr-3 text-xs text-muted-foreground">
                        {payment.provider}
                        {payment.method ? ` · ${payment.method}` : ""}
                      </td>
                      <td className="py-3 pr-3">
                        <StatusBadge status={payment.status.toLowerCase()} />
                      </td>
                      <td className="whitespace-nowrap py-3 text-right text-xs text-muted-foreground">
                        {formatDateTime(payment.date)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <ChartEmpty label="No payments yet." />
            )}
          </CardContent>
        </Card>
      </div>

      <p className="text-xs text-muted-foreground">
        Registration totals include paid or fee-waived registrations. Revenue counts successful payments only.
      </p>
    </div>
  )
}
