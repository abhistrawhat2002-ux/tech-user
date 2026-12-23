"use client"

import { useState } from "react"
import { Loader2, RefreshCw, Trophy } from "lucide-react"
import { AdminPageHeader, StatusBadge } from "@/components/admin/event-admin-ui"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LoadingIndicator } from "@/components/ui/loading-indicator"
import { adminApiFetch, useAdminApi } from "@/lib/admin-api-client"

type CoordinatorEvent = {
  id: string
  title: string
  eventDate: string
  status: string
}
type EventsResponse = { items: CoordinatorEvent[] }
type Winner = {
  id: string
  registrationId: string
  participantName: string
  participantEmail: string
  position: number
  awardTitle: string | null
  totalScore: number | null
  status: "draft" | "published"
}
type ResultsResponse = { winners: Winner[] }

export default function CoordinatorResultsPage() {
  const eventsApi = useAdminApi<EventsResponse>("/api/coordinator/events")
  const event = eventsApi.data?.items[0]
  const resultsUrl = event
    ? `/api/coordinator/events/${encodeURIComponent(event.id)}/results?page=1`
    : ""
  const resultsApi = useAdminApi<ResultsResponse>(resultsUrl, Boolean(event))
  const [topCount, setTopCount] = useState("3")
  const [calculating, setCalculating] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [publishDialogOpen, setPublishDialogOpen] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const winners = resultsApi.data?.winners ?? []
  const published = winners.some((winner) => winner.status === "published")
  const canCalculate = event?.status === "closed" || event?.status === "completed"
  const draftWinners = winners.filter((winner) => winner.status === "draft")

  async function calculateWinners() {
    if (!event) return
    const count = Number(topCount)
    if (!Number.isInteger(count) || count < 1 || count > 100) {
      setActionError("Choose between 1 and 100 winner positions.")
      return
    }

    setCalculating(true)
    setActionError(null)
    setNotice(null)
    try {
      const result = await adminApiFetch<{ items: unknown[] }>(
        `/api/coordinator/events/${encodeURIComponent(event.id)}/results`,
        {
          method: "POST",
          body: JSON.stringify({ action: "calculate", topCount: count }),
        },
      )
      setNotice(`${result.items.length} top result${result.items.length === 1 ? "" : "s"} calculated. Tied totals share a rank.`)
      resultsApi.refresh()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not calculate winners.")
    } finally {
      setCalculating(false)
    }
  }

  async function publishWinners() {
    if (!event || draftWinners.length === 0 || event.status !== "completed") return
    setPublishing(true)
    setActionError(null)
    setNotice(null)
    try {
      const result = await adminApiFetch<{ published: number }>(
        `/api/coordinator/events/${encodeURIComponent(event.id)}/results`,
        {
          method: "POST",
          body: JSON.stringify({ action: "publish" }),
        },
      )
      setNotice(`${result.published} winner${result.published === 1 ? "" : "s"} published for participants.`)
      setPublishDialogOpen(false)
      resultsApi.refresh()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not publish winners.")
    } finally {
      setPublishing(false)
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Event results"
        description="Calculate top places from saved marks for your assigned event."
        action={
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => {
              eventsApi.refresh()
              resultsApi.refresh()
            }}
          >
            <RefreshCw className="size-4" />
            Refresh
          </Button>
        }
      />

      {(eventsApi.error || resultsApi.error || actionError) && (
        <div role="alert" className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">
          {actionError ?? eventsApi.error ?? resultsApi.error}
        </div>
      )}
      {notice && <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">{notice}</p>}
      {(eventsApi.loading || resultsApi.loading) && (
        <LoadingIndicator label={eventsApi.loading ? "Loading assigned event..." : "Loading event results..."} />
      )}

      {!eventsApi.loading && !eventsApi.error && !event && (
        <Card>
          <CardContent className="py-10 text-center">
            <Trophy className="mx-auto size-8 text-muted-foreground" />
            <p className="mt-3 font-medium">No event assigned</p>
            <p className="mt-1 text-sm text-muted-foreground">Ask an administrator to assign one event to your coordinator account.</p>
          </CardContent>
        </Card>
      )}

      {event && (
        <>
          {!canCalculate && (
            <p className="rounded-lg border border-muted bg-muted/40 p-3 text-sm text-muted-foreground">
              Winner calculation is available after the administrator closes registration.
            </p>
          )}
          {event.status === "closed" && draftWinners.length > 0 && (
            <p className="rounded-lg border border-muted bg-muted/40 p-3 text-sm text-muted-foreground">
              Winners are still drafts. Ask an administrator to mark the event completed before publishing them.
            </p>
          )}
          {published && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm">
              Results have been published and are locked. Contact an administrator if a correction is needed.
            </p>
          )}

          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <CardTitle className="text-base">Calculate top results</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  Saved marks are totaled across judges. Equal totals share the same rank.
                </p>
              </div>
              <div className="flex items-end gap-2">
                <div className="space-y-1">
                  <Label htmlFor="coordinator-top-count" className="text-xs">Top places</Label>
                  <Input
                    id="coordinator-top-count"
                    type="number"
                    min={1}
                    max={100}
                    step={1}
                    value={topCount}
                    onChange={(inputEvent) => setTopCount(inputEvent.target.value)}
                    disabled={!canCalculate || published || calculating}
                    className="h-9 w-24"
                  />
                </div>
                <Button onClick={() => void calculateWinners()} disabled={!canCalculate || published || calculating}>
                  {calculating ? <Loader2 className="size-4 animate-spin" /> : <Trophy className="size-4" />}
                  Calculate winners
                </Button>
              </div>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">Calculated winners</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  Publishing makes completed-event results visible to participants in the event app.
                </p>
              </div>
              <Button
                variant="secondary"
                onClick={() => setPublishDialogOpen(true)}
                disabled={event.status !== "completed" || published || draftWinners.length === 0 || publishing}
              >
                {publishing ? <Loader2 className="size-4 animate-spin" /> : <Trophy className="size-4" />}
                Publish winners
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {winners.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No calculated winners yet. Enter marks from the Users page, then calculate the top places.
                </p>
              ) : (
                winners.map((winner) => (
                  <div key={winner.id} className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
                    <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Trophy className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{winner.awardTitle ?? `#${winner.position}`} · {winner.participantName}</p>
                      <p className="break-all text-xs text-muted-foreground">{winner.participantEmail}</p>
                    </div>
                    <p className="font-semibold">#{winner.position}{winner.totalScore !== null ? ` · ${winner.totalScore.toFixed(2)} marks` : ""}</p>
                    <StatusBadge status={winner.status} />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </>
      )}

      <Dialog open={publishDialogOpen} onOpenChange={(open) => { if (!publishing) setPublishDialogOpen(open) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Publish winners?</DialogTitle>
            <DialogDescription>
              Published results for {event?.title ?? "this event"} will be visible to participants in the event app and locked.
            </DialogDescription>
          </DialogHeader>
          {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPublishDialogOpen(false)} disabled={publishing}>Cancel</Button>
            <Button variant="secondary" onClick={() => void publishWinners()} disabled={publishing}>
              {publishing ? <Loader2 className="size-4 animate-spin" /> : null}
              Publish for participants
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
