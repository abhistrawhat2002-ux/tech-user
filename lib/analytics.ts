export type AnalyticsKpis = {
  totalEvents: number
  publishedEvents: number
  draftEvents: number
  closedEvents: number
  completedEvents: number
  totalRegistrations: number
  cancelledRegistrations: number
  totalPayments: number
  paidPayments: number
  failedPayments: number
  expiredPayments: number
  notRequiredPayments: number
  totalRevenue: number
  failedAmount: number
  averageTicket: number
  paymentSuccessRate: number
  totalCapacity: number
  seatsFilledPercent: number
  totalWinners: number
  publishedWinners: number
  publishedCertificates: number
}

export type MonthlyPerformancePoint = {
  month: string
  label: string
  registrations: number
  revenue: number
}

export type DailyActivityPoint = {
  date: string
  label: string
  registrations: number
  revenue: number
}

export type StatusBreakdownPoint = {
  status: string
  count: number
  amount: number
}

export type MethodBreakdownPoint = {
  method: string
  count: number
  amount: number
}

export type EventStatusPoint = {
  status: string
  count: number
}

export type DepartmentPerformancePoint = {
  department: string
  events: number
  registrations: number
  revenue: number
}

export type CategoryPerformancePoint = {
  category: string
  events: number
  registrations: number
  revenue: number
}

export type EventPerformancePoint = {
  id: string
  title: string
  department: string
  status: string
  fee: number
  capacity: number
  registrations: number
  revenue: number
  fillRate: number
}

export type RecentPaymentPoint = {
  id: string
  participantName: string
  eventTitle: string
  amount: number
  status: string
  provider: string
  method: string | null
  date: string
}

export type AnalyticsData = {
  kpis: AnalyticsKpis
  monthlyPerformance: MonthlyPerformancePoint[]
  dailyActivity: DailyActivityPoint[]
  paymentStatusBreakdown: StatusBreakdownPoint[]
  paymentMethodBreakdown: MethodBreakdownPoint[]
  eventStatusBreakdown: EventStatusPoint[]
  departmentPerformance: DepartmentPerformancePoint[]
  categoryPerformance: CategoryPerformancePoint[]
  topEvents: EventPerformancePoint[]
  eventPerformance: EventPerformancePoint[]
  recentPayments: RecentPaymentPoint[]
}
