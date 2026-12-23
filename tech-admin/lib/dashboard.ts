import type { EventStatus } from "@/lib/event-management"

export type DashboardEvent = {
  id: string
  title: string
  departmentName: string
  venue: string
  eventDate: string
  capacity: number
  status: EventStatus
}

export type DashboardRegistration = {
  id: string
  participantName: string
  participantEmail: string
  eventTitle: string
  registeredAt: string
}

export type DashboardData = {
  date: string
  previousDate: string
  today: {
    registrations: number
    revenue: number
    successfulPayments: number
    eventCount: number
    events: DashboardEvent[]
    recentRegistrations: DashboardRegistration[]
  }
  previousDay: {
    registrations: number
    revenue: number
    successfulPayments: number
  }
  upcoming: {
    eventCount: number
    events: DashboardEvent[]
  }
}
