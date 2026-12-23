export type CertificateType = "participation" | "winner"

export type CertificateRow = {
  id: string
  event_id: string
  registration_id: string
  certificate_type: CertificateType
  winner_position: number | null
  status: "draft" | "published"
  published_at: string | null
  event_registrations:
    | { participant_name: string; participant_email: string; team_name: string | null }
    | { participant_name: string; participant_email: string; team_name: string | null }[]
    | null
}

export type CertificateItem = {
  id: string
  eventId: string
  registrationId: string
  participantName: string
  participantEmail: string
  teamName: string | null
  certificateType: CertificateType
  winnerPosition: number | null
  status: "draft" | "published"
  publishedAt: string | null
}

export function isCertificateType(value: string): value is CertificateType {
  return value === "participation" || value === "winner"
}

export function toCertificateItem(row: CertificateRow): CertificateItem {
  const registration = Array.isArray(row.event_registrations)
    ? row.event_registrations[0] ?? null
    : row.event_registrations

  return {
    id: row.id,
    eventId: row.event_id,
    registrationId: row.registration_id,
    participantName: registration?.participant_name ?? "Participant unavailable",
    participantEmail: registration?.participant_email ?? "",
    teamName: registration?.team_name ?? null,
    certificateType: row.certificate_type,
    winnerPosition: row.winner_position,
    status: row.status,
    publishedAt: row.published_at,
  }
}
