"use client"

import { useState } from "react"
import { Award, Loader2, RefreshCw } from "lucide-react"
import { AdminPageHeader, StatusBadge } from "@/components/admin/event-admin-ui"
import { CertificateDemoDialog } from "@/components/certificates/certificate-demo-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { LoadingIndicator } from "@/components/ui/loading-indicator"
import { adminApiFetch, useAdminApi } from "@/lib/admin-api-client"
import type { CertificateItem, CertificateType } from "@/lib/certificate-api"
import type { AdminEvent, PagedResult } from "@/lib/event-management"

type EventsResponse = PagedResult<AdminEvent>
type CertificatesResponse = { items: CertificateItem[] }

const certificateKinds: {
  type: CertificateType
  title: string
  description: string
}[] = [
  {
    type: "participation",
    title: "Participation certificates",
    description: "Active registrations with successful payment or payment not required.",
  },
  {
    type: "winner",
    title: "Winner certificates",
    description: "Every ranked winner from the event marks and results.",
  },
]

export default function AdminCertificatesPage() {
  const [eventPage, setEventPage] = useState(1)
  const eventsApi = useAdminApi<EventsResponse>(`/api/admin/events?page=${eventPage}`)
  const events = eventsApi.data?.items ?? []
  const [eventId, setEventId] = useState("")
  const selectedEventId = events.some((event) => event.id === eventId) ? eventId : events[0]?.id ?? ""
  const selectedEvent = events.find((event) => event.id === selectedEventId)
  const certificatesUrl = selectedEventId
    ? `/api/admin/certificates?eventId=${encodeURIComponent(selectedEventId)}`
    : ""
  const certificatesApi = useAdminApi<CertificatesResponse>(certificatesUrl, Boolean(selectedEventId))
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function runAction(certificateType: CertificateType, action: "generate" | "publish") {
    if (!selectedEventId) return
    if (
      action === "publish" &&
      !window.confirm(`Publish the ${certificateType} certificates for ${selectedEvent?.title ?? "this event"}?`)
    ) return

    const key = `${certificateType}:${action}`
    setBusyAction(key)
    setActionError(null)
    setNotice(null)
    try {
      const result = await adminApiFetch<{ generated?: number; published?: number }>("/api/admin/certificates", {
        method: "POST",
        body: JSON.stringify({ eventId: selectedEventId, certificateType, action }),
      })
      const count = action === "generate" ? result.generated ?? 0 : result.published ?? 0
      setNotice(
        action === "generate"
          ? `${count} ${certificateType} certificate${count === 1 ? "" : "s"} prepared. Review the list before publishing.`
          : `${count} ${certificateType} certificate${count === 1 ? "" : "s"} published.`,
      )
      certificatesApi.refresh()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : `Could not ${action} certificates.`)
    } finally {
      setBusyAction(null)
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Certificates"
        description="Prepare, review, and explicitly publish participation and winner certificates."
        action={
          <div className="flex flex-wrap gap-2">
            <CertificateDemoDialog />
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => {
                eventsApi.refresh()
                certificatesApi.refresh()
                setActionError(null)
                setNotice(null)
              }}
            >
              <RefreshCw className="size-4" /> Refresh
            </Button>
          </div>
        }
      />

      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1 space-y-2">
            <label htmlFor="certificate-event" className="text-sm font-medium">Event</label>
            <select
              id="certificate-event"
              value={selectedEventId}
              onChange={(event) => {
                setEventId(event.target.value)
                setNotice(null)
                setActionError(null)
              }}
              disabled={events.length === 0 || eventsApi.loading}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              {events.length === 0 && <option value="">No events available</option>}
              {events.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}
            </select>
          </div>
          {selectedEvent && (
            <div className="flex items-center gap-2">
              <StatusBadge status={selectedEvent.status} />
              {eventsApi.data && eventsApi.data.totalPages > 1 && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    disabled={eventPage <= 1 || eventsApi.loading}
                    onClick={() => {
                      setEventPage((page) => page - 1)
                      setEventId("")
                    }}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    disabled={eventPage >= eventsApi.data.totalPages || eventsApi.loading}
                    onClick={() => {
                      setEventPage((page) => page + 1)
                      setEventId("")
                    }}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {actionError && <p role="alert" className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">{actionError}</p>}
      {notice && <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">{notice}</p>}
      {(eventsApi.error || certificatesApi.error) && (
        <p role="alert" className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">
          {eventsApi.error ?? certificatesApi.error}
        </p>
      )}
      {(eventsApi.loading || certificatesApi.loading) && (
        <LoadingIndicator label={eventsApi.loading ? "Loading events..." : "Loading certificates..."} />
      )}

      {!eventsApi.loading && events.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">Create an event before issuing certificates.</CardContent></Card>
      ) : selectedEvent && (
        <div className="grid gap-5 xl:grid-cols-2">
          {certificateKinds.map((kind) => {
            const certificates = (certificatesApi.data?.items ?? []).filter((item) => item.certificateType === kind.type)
            const draftCount = certificates.filter((item) => item.status === "draft").length
            return (
              <Card key={kind.type}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Award className="size-5 text-primary" />
                    {kind.title}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">{kind.description}</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      onClick={() => void runAction(kind.type, "generate")}
                      disabled={selectedEvent.status !== "completed" || busyAction !== null || certificatesApi.loading}
                    >
                      {busyAction === `${kind.type}:generate` && <Loader2 className="size-4 animate-spin" />}
                      Prepare certificates
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => void runAction(kind.type, "publish")}
                      disabled={draftCount === 0 || busyAction !== null || certificatesApi.loading}
                    >
                      {busyAction === `${kind.type}:publish` && <Loader2 className="size-4 animate-spin" />}
                      Publish {draftCount ? `${draftCount} draft${draftCount === 1 ? "" : "s"}` : "certificates"}
                    </Button>
                  </div>
                  {selectedEvent.status !== "completed" && (
                    <p className="text-sm text-muted-foreground">Mark the event completed before preparing certificates.</p>
                  )}
                  {kind.type === "winner" && draftCount > 0 && (
                    <p className="text-sm text-muted-foreground">Publish the event’s winner results before publishing winner certificates.</p>
                  )}
                  {certificates.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                      No certificates prepared for this event yet.
                    </p>
                  ) : (
                    <div className="max-h-[28rem] space-y-2 overflow-y-auto">
                      {certificates.map((certificate) => (
                        <div key={certificate.id} className="flex items-center gap-3 rounded-lg border p-3">
                          {kind.type === "winner" && (
                            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                              {certificate.winnerPosition}
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">{certificate.participantName}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {certificate.participantEmail}{certificate.teamName ? ` · ${certificate.teamName}` : ""}
                            </p>
                          </div>
                          <StatusBadge status={certificate.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
