export type EventStatus = "draft" | "published" | "closed" | "completed"
export type TeamFormat = "individual" | "up-to-two" | "exactly-two" | "two-or-three" | "demo-team"
export type EventInfoIconName =
  | "calendar"
  | "document"
  | "presentation"
  | "code"
  | "debug"
  | "terminal"
  | "trophy"
  | "brain"
  | "timer"
  | "shield"
  | "target"
  | "idea"
  | "checklist"
  | "info"
  | "people"
export type EventPaymentStatus = "pending" | "success" | "failed" | "expired" | "not_required"
export type RegistrationStatus = "registered" | "cancelled"
export type WinnerStatus = "draft" | "published"

export type EventInfoSection = {
  icon: EventInfoIconName
  label: string
  title: string
  description: string
  items: string[]
}

export type EventDisplayDetails = {
  focus: string
  bring: string
  overviewTitle: string
  overview: string
  sections: EventInfoSection[]
}

export type Department = {
  id: string
  name: string
  eventCount: number
}

export type Coordinator = {
  id: string
  userId: string
  fullName: string
  email: string
  eventId: string | null
  createdAt: string
}

export type CoordinatorEventOption = {
  id: string
  title: string
  eventDate: string
  departmentName: string
  status: EventStatus
}

export type AdminEvent = {
  id: string
  title: string
  category: string
  departmentId: string
  departmentName: string
  description: string
  fee: number
  eventDate: string
  venue: string
  capacity: number
  registrationDeadline: string
  posterUrl: string | null
  teamFormat: TeamFormat
  displayDetails: EventDisplayDetails
  status: EventStatus
  registrationCount: number
}

export type EventRegistration = {
  id: string
  eventId: string
  eventTitle: string
  departmentName: string
  participantName: string
  participantEmail: string
  participantPhone: string
  collegeName: string | null
  teamName: string | null
  leaderRollNumber: string | null
  leaderDepartment: string | null
  leaderYear: string | null
  organizerNotes: string | null
  teamMembers: {
    name: string
    rollNumber: string
    collegeName: string
    phone: string
  }[]
  feeAmount: number
  status: RegistrationStatus
  registeredAt: string
  paymentStatus: EventPaymentStatus
}

export type EventPaymentProvider = "manual" | "cashfree"

export type EventPayment = {
  id: string
  registrationId: string
  eventId: string
  participantName: string
  participantEmail: string
  eventTitle: string
  departmentName: string
  amount: number
  status: EventPaymentStatus
  transactionId: string | null
  paymentProvider: EventPaymentProvider
  cashfreeOrderId: string | null
  paymentMethod: string | null
  date: string
  verifiedAt: string | null
}

export type EventWinner = {
  id: string
  eventId: string
  eventTitle: string
  eventDate: string
  registrationId: string
  participantName: string
  participantEmail: string
  position: number
  totalScore: number | null
  awardTitle: string | null
  status: WinnerStatus
}

export type PagedResult<T> = {
  items: T[]
  page: number
  pageSize: number
  total: number
  totalPages: number
}
