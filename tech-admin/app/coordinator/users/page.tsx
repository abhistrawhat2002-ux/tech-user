"use client"

import { useState } from "react"
import { Loader2, MoreHorizontal, RefreshCw, UsersRound } from "lucide-react"
import { AdminPageHeader } from "@/components/admin/event-admin-ui"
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LoadingIndicator } from "@/components/ui/loading-indicator"
import { adminApiFetch, useAdminApi } from "@/lib/admin-api-client"

type CoordinatorEvent = {
  id: string
  title: string
  eventDate: string
  status: string
  capacity: number
  registrationDeadline: string
}
type EventsResponse = { items: CoordinatorEvent[] }
type Score = {
  judge_name: string
  score: number
  notes: string
}
type Participant = {
  id: string
  participantName: string
  participantEmail: string
  teamName: string | null
  department: string | null
  section: string | null
  year: string | null
  paymentStatus: string
  scores: Score[]
  coordinatorScore: number | null
  coordinatorScoreNotes: string
}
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
type ParticipantsResponse = {
  items: Participant[]
  winners: Winner[]
  page: number
  pageSize: number
  total: number
  totalPages: number
}

function toIndiaDateTimeInput(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date)
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? ""
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`
}

function toIndiaIsoDateTime(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    throw new Error("Choose a valid registration deadline.")
  }
  const date = new Date(`${value}:00+05:30`)
  if (Number.isNaN(date.getTime())) throw new Error("Choose a valid registration deadline.")
  return date.toISOString()
}

function isEligible(paymentStatus: string) {
  return paymentStatus === "success" || paymentStatus === "not_required"
}

function display(value: string | null | undefined) {
  return value?.trim() || "—"
}

export default function CoordinatorUsersPage() {
  const eventsApi = useAdminApi<EventsResponse>("/api/coordinator/events")
  const event = eventsApi.data?.items[0]
  const [page, setPage] = useState(1)
  const [participant, setParticipant] = useState<Participant | null>(null)
  const [score, setScore] = useState("")
  const [notes, setNotes] = useState("")
  const [saving, setSaving] = useState(false)
  const [savingEvent, setSavingEvent] = useState(false)
  const [statusAction, setStatusAction] = useState<"close" | "reopen" | null>(null)
  const [eventSettingsOpen, setEventSettingsOpen] = useState(false)
  const [capacity, setCapacity] = useState("")
  const [registrationDeadline, setRegistrationDeadline] = useState("")
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const resultsUrl = event
    ? `/api/coordinator/events/${encodeURIComponent(event.id)}/results?page=${page}`
    : ""
  const resultsApi = useAdminApi<ParticipantsResponse>(resultsUrl, Boolean(event))
  const participants = resultsApi.data?.items ?? []
  const totalPages = resultsApi.data?.totalPages ?? 1
  const winners = resultsApi.data?.winners ?? []
  const published = winners.some((winner) => winner.status === "published")
  const canScore = event?.status === "closed" || event?.status === "completed"
  const canManageEvent = event?.status === "published" || event?.status === "closed"

  function openEventSettings() {
    if (!event) return
    setCapacity(String(event.capacity))
    setRegistrationDeadline(toIndiaDateTimeInput(event.registrationDeadline))
    setActionError(null)
    setEventSettingsOpen(true)
  }

  function openMarks(row: Participant) {
    setParticipant(row)
    setScore(row.coordinatorScore === null ? "" : String(row.coordinatorScore))
    setNotes(row.coordinatorScoreNotes ?? "")
    setActionError(null)
  }

  async function saveMarks() {
    if (!event || !participant) return
    const value = Number(score)
    if (!score.trim() || !Number.isFinite(value) || value < 0 || value > 1000) {
      setActionError("Enter marks from 0 to 1,000.")
      return
    }

    setSaving(true)
    setActionError(null)
    setNotice(null)
    try {
      await adminApiFetch(`/api/coordinator/events/${encodeURIComponent(event.id)}/results`, {
        method: "POST",
        body: JSON.stringify({
          action: "score",
          registrationId: participant.id,
          score: value,
          notes,
        }),
      })
      setParticipant(null)
      setNotice(`Marks saved for ${participant.participantName}. Recalculate winners to refresh the ranking.`)
      resultsApi.refresh()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not save participant marks.")
    } finally {
      setSaving(false)
    }
  }

  async function updateEventStatus() {
    if (!event || !statusAction) return
    setSavingEvent(true)
    setActionError(null)
    setNotice(null)
    try {
      await adminApiFetch("/api/coordinator/events", {
        method: "PATCH",
        body: JSON.stringify({ eventId: event.id, action: statusAction }),
      })
      setNotice(statusAction === "close" ? "Registration closed for this event." : "Registration reopened. Recalculate winners after registrations are complete.")
      setStatusAction(null)
      eventsApi.refresh()
      resultsApi.refresh()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not update event registration status.")
    } finally {
      setSavingEvent(false)
    }
  }

  async function saveEventSettings() {
    if (!event) return
    const newCapacity = Number(capacity)
    if (!Number.isInteger(newCapacity) || newCapacity < event.capacity || newCapacity > 1_000_000) {
      setActionError(`Capacity must be a whole number from ${event.capacity.toLocaleString()} to 1,000,000.`)
      return
    }

    const payload: { eventId: string; action: "update"; capacity?: number; registrationDeadline?: string } = {
      eventId: event.id,
      action: "update",
    }
    if (newCapacity !== event.capacity) payload.capacity = newCapacity
    if (registrationDeadline !== toIndiaDateTimeInput(event.registrationDeadline)) {
      try {
        payload.registrationDeadline = toIndiaIsoDateTime(registrationDeadline)
      } catch (error) {
        setActionError(error instanceof Error ? error.message : "Choose a valid registration deadline.")
        return
      }
    }
    if (payload.capacity === undefined && payload.registrationDeadline === undefined) {
      setActionError("Change capacity or registration deadline before saving.")
      return
    }

    setSavingEvent(true)
    setActionError(null)
    setNotice(null)
    try {
      await adminApiFetch("/api/coordinator/events", {
        method: "PATCH",
        body: JSON.stringify(payload),
      })
      setNotice("Event registration settings updated.")
      setEventSettingsOpen(false)
      eventsApi.refresh()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not update event settings.")
    } finally {
      setSavingEvent(false)
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Event users"
        description={event
          ? `${event.title} · registration ${event.status}`
          : "Review registrations for your assigned event."}
        action={
          <div className="flex flex-wrap gap-2">
            {event && canManageEvent && (
              <>
                <Button variant="outline" onClick={openEventSettings} disabled={savingEvent}>
                  Edit capacity / deadline
                </Button>
                <Button
                  variant={event.status === "published" ? "destructive" : "default"}
                  onClick={() => {
                    setActionError(null)
                    setStatusAction(event.status === "published" ? "close" : "reopen")
                  }}
                  disabled={savingEvent}
                >
                  {event.status === "published" ? "Close registration" : "Reopen registration"}
                </Button>
              </>
            )}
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
          </div>
        }
      />

      {(eventsApi.error || resultsApi.error || actionError) && (
        <div role="alert" className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">
          {actionError ?? eventsApi.error ?? resultsApi.error}
        </div>
      )}
      {notice && <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">{notice}</p>}
      {(eventsApi.loading || resultsApi.loading) && (
        <LoadingIndicator label={eventsApi.loading ? "Loading assigned event..." : "Loading event users..."} />
      )}

      {!eventsApi.loading && !eventsApi.error && !event && (
        <Card>
          <CardContent className="py-10 text-center">
            <UsersRound className="mx-auto size-8 text-muted-foreground" />
            <p className="mt-3 font-medium">No event assigned</p>
            <p className="mt-1 text-sm text-muted-foreground">Ask an administrator to assign one event to your coordinator account.</p>
          </CardContent>
        </Card>
      )}

      {event && (
        <>
          {!canScore && (
            <p className="rounded-lg border border-muted bg-muted/40 p-3 text-sm text-muted-foreground">
              Participants are visible now. Marks can be entered after the administrator closes registration for this event.
            </p>
          )}
          {published && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm">
              Results have been published and are locked. Contact an administrator if a correction is needed.
            </p>
          )}

          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">Registered users</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  {resultsApi.data?.total ?? 0} active registrations
                </p>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {resultsApi.loading ? <LoadingIndicator label="Loading registered users..." /> :
                participants.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">No active registrations were found for this event.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[860px] text-left text-sm">
                      <thead className="border-b text-xs text-muted-foreground">
                        <tr>
                          <th className="px-2 py-3 font-medium">Name</th>
                          <th className="px-2 py-3 font-medium">Team name</th>
                          <th className="px-2 py-3 font-medium">Email</th>
                          <th className="px-2 py-3 font-medium">Department</th>
                          <th className="px-2 py-3 font-medium">Section</th>
                          <th className="px-2 py-3 font-medium">Year</th>
                          <th className="px-2 py-3 font-medium">Payment</th>
                          <th className="px-2 py-3 text-right font-medium"><span className="sr-only">Actions</span></th>
                        </tr>
                      </thead>
                      <tbody>
                        {participants.map((row) => {
                          const eligible = isEligible(row.paymentStatus)
                          return (
                            <tr key={row.id} className="border-b last:border-0">
                              <td className="px-2 py-3">
                                <p className="font-medium">{row.participantName}</p>
                              </td>
                              <td className="px-2 py-3">{display(row.teamName)}</td>
                              <td className="px-2 py-3 break-all">{row.participantEmail}</td>
                              <td className="px-2 py-3">{display(row.department)}</td>
                              <td className="px-2 py-3">{display(row.section)}</td>
                              <td className="px-2 py-3">{display(row.year)}</td>
                              <td className="px-2 py-3">
                                <span className={`rounded-full px-2 py-1 text-xs capitalize ${eligible ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                                  {row.paymentStatus.replaceAll("_", " ")}
                                </span>
                              </td>
                              <td className="px-2 py-3 text-right">
                                <DropdownMenu>
                                  <DropdownMenuTrigger aria-label={`Actions for ${row.participantName}`}>
                                    <MoreHorizontal className="size-4" />
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent>
                                    <DropdownMenuItem
                                      disabled={!canScore || published || !eligible}
                                      onClick={() => openMarks(row)}
                                    >
                                      {row.coordinatorScore === null ? "Add marks" : "Edit marks"}
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              {resultsApi.data && resultsApi.data.totalPages > 1 && (
                <div className="flex items-center justify-between border-t pt-4 text-sm">
                  <span className="text-muted-foreground">Page {resultsApi.data.page} of {resultsApi.data.totalPages}</span>
                  <div className="flex gap-2">
                    <Button variant="outline" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</Button>
                    <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))}>Next</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

        </>
      )}

      <Dialog open={participant !== null} onOpenChange={(open) => { if (!open && !saving) setParticipant(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{participant?.coordinatorScore === null ? "Add marks" : "Edit marks"}</DialogTitle>
            <DialogDescription>
              {participant ? `Enter marks for ${participant.participantName}. Scores from all judges are added for ranking.` : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="participant-marks">Marks (0–1,000)</Label>
              <Input
                id="participant-marks"
                type="number"
                min={0}
                max={1000}
                step="0.01"
                value={score}
                onChange={(event) => setScore(event.target.value)}
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="participant-notes">Notes (optional)</Label>
              <textarea
                id="participant-notes"
                value={notes}
                maxLength={1000}
                onChange={(event) => setNotes(event.target.value)}
                disabled={saving}
                className="min-h-24 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-60"
              />
            </div>
          </div>
          {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setParticipant(null)} disabled={saving}>Cancel</Button>
            <Button onClick={() => void saveMarks()} disabled={saving || !score.trim()}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : null}
              Save marks
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={statusAction !== null} onOpenChange={(open) => { if (!open && !savingEvent) setStatusAction(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{statusAction === "close" ? "Close event registration?" : "Reopen event registration?"}</DialogTitle>
            <DialogDescription>
              {statusAction === "close"
                ? "Participants will no longer be able to register. Closing registration enables marks and winner calculation."
                : "Registration will open again. Existing marks remain, but calculated draft winners will be cleared and need recalculation."}
            </DialogDescription>
          </DialogHeader>
          {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusAction(null)} disabled={savingEvent}>Cancel</Button>
            <Button
              variant={statusAction === "close" ? "destructive" : "default"}
              onClick={() => void updateEventStatus()}
              disabled={savingEvent}
            >
              {savingEvent ? <Loader2 className="size-4 animate-spin" /> : null}
              {statusAction === "close" ? "Close registration" : "Reopen registration"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={eventSettingsOpen} onOpenChange={(open) => { if (!savingEvent) setEventSettingsOpen(open) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit event registration settings</DialogTitle>
            <DialogDescription>
              You can increase capacity and move the registration deadline. Other event details remain administrator-managed.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="coordinator-capacity">Registration capacity</Label>
              <Input
                id="coordinator-capacity"
                type="number"
                min={event?.capacity ?? 1}
                max={1_000_000}
                step={1}
                value={capacity}
                onChange={(inputEvent) => setCapacity(inputEvent.target.value)}
                disabled={savingEvent}
              />
              <p className="text-xs text-muted-foreground">Capacity can only be increased, up to 1,000,000 registrations.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="coordinator-deadline">Registration deadline (IST)</Label>
              <Input
                id="coordinator-deadline"
                type="datetime-local"
                value={registrationDeadline}
                onChange={(inputEvent) => setRegistrationDeadline(inputEvent.target.value)}
                disabled={savingEvent}
              />
            </div>
          </div>
          {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEventSettingsOpen(false)} disabled={savingEvent}>Cancel</Button>
            <Button onClick={() => void saveEventSettings()} disabled={savingEvent}>
              {savingEvent ? <Loader2 className="size-4 animate-spin" /> : null}
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
