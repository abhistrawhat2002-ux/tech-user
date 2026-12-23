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

type AssignedEvent = {
  id: string
  title: string
  eventDate: string
  status: string
}
type EventsResponse = { items: AssignedEvent[] }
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

export default function CoordinatorCertificatesPage() {
  const eventsApi = useAdminApi<EventsResponse>("/api/coordinator/events")
  const event = eventsApi.data?.items[0]
  const certificatesUrl = event
    ? `/api/coordinator/events/${encodeURIComponent(event.id)}/certificates`
    : ""
  const certificatesApi = useAdminApi<CertificatesResponse>(certificatesUrl, Boolean(event))
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function runAction(certificateType: CertificateType, action: "generate" | "publish") {
    if (!event) return
    if (
      action === "publish" &&
      !window.confirm(`Publish the ${certificateType} certificates for ${event.title}?`)
    ) return

    const key = `${certificateType}:${action}`
    setBusyAction(key)
    setActionError(null)
    setNotice(null)
    try {
      const result = await adminApiFetch<{ generated?: number; published?: number }>(
        `/api/coordinator/events/${encodeURIComponent(event.id)}/certificates`,
        {
          method: "POST",
          body: JSON.stringify({ certificateType, action }),
        },
      )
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
        title="Event certificates"
        description="Prepare and publish participation and winner certificates for your assigned event."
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

      {(eventsApi.error || certificatesApi.error || actionError) && (
        <p role="alert" className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">
          {actionError ?? eventsApi.error ?? certificatesApi.error}
        </p>
      )}
      {notice && <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">{notice}</p>}
      {(eventsApi.loading || certificatesApi.loading) && (
        <LoadingIndicator label={eventsApi.loading ? "Loading assigned event..." : "Loading certificates..."} />
      )}

      {!eventsApi.loading && !eventsApi.error && !event ? (
        <Card>
          <CardContent className="py-10 text-center">
            <Award className="mx-auto size-9 text-muted-foreground" />
            <p className="mt-3 font-medium">No event assigned</p>
            <p className="mt-1 text-sm text-muted-foreground">Ask an administrator to assign an event to your coordinator account.</p>
          </CardContent>
        </Card>
      ) : event && (
        <>
          <Card>
            <CardContent className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-semibold">{event.title}</h2>
                <p className="text-sm text-muted-foreground">{event.eventDate}</p>
              </div>
              <StatusBadge status={event.status} />
            </CardContent>
          </Card>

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
                        disabled={event.status !== "completed" || busyAction !== null || certificatesApi.loading}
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
                    {event.status !== "completed" && (
                      <p className="text-sm text-muted-foreground">Certificates can be prepared after the event is completed.</p>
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
        </>
      )}
    </div>
  )
}
