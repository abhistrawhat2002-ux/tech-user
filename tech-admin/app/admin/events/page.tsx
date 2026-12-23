"use client"

import Link from "next/link"
import { useState } from "react"
import { CalendarDays, Filter, MapPin, Plus, RotateCcw, UsersRound } from "lucide-react"
import { AdminPageHeader, StatusBadge } from "@/components/admin/event-admin-ui"
import { LoadingIndicator } from "@/components/ui/loading-indicator"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
import { adminApiFetch, useAdminApi } from "@/lib/admin-api-client"
import type { AdminEvent, EventStatus, PagedResult, TeamFormat } from "@/lib/event-management"

const statusLabel: Record<EventStatus, string> = {
  draft: "Draft",
  published: "Published",
  closed: "Closed",
  completed: "Completed",
}

const teamFormatLabel: Record<TeamFormat, string> = {
  individual: "Individual",
  "up-to-two": "Individual or team of 2",
  "exactly-two": "Team of 2",
  "two-or-three": "Team of 2 or 3",
  "demo-team": "Individual or team of up to 3",
}

function displayDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

export default function EventsPage() {
  const [filters, setFilters] = useState({ search: "", status: "all" })
  const [draftFilters, setDraftFilters] = useState(filters)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [actionError, setActionError] = useState<string | null>(null)
  const [savingId, setSavingId] = useState("")
  const [savingStatus, setSavingStatus] = useState<EventStatus | null>(null)
  const [confirmation, setConfirmation] = useState<{
    event: AdminEvent
    status: "published" | "closed" | "completed"
  } | null>(null)

  const params = new URLSearchParams({ page: String(page), status: filters.status })
  if (filters.search.trim()) params.set("search", filters.search.trim())
  const { data, loading, error, refresh } = useAdminApi<PagedResult<AdminEvent>>(`/api/admin/events?${params}`)
  const events = data?.items ?? []
  const activeFilterCount = [Boolean(filters.search.trim()), filters.status !== "all"].filter(Boolean).length

  function openFilters() {
    setDraftFilters(filters)
    setFiltersOpen(true)
  }

  function resetDraftFilters() {
    setDraftFilters({ search: "", status: "all" })
  }

  function applyFilters() {
    setFilters({ search: draftFilters.search.trim(), status: draftFilters.status })
    setPage(1)
    setFiltersOpen(false)
  }

  async function changeStatus(event: AdminEvent, nextStatus: EventStatus): Promise<boolean> {
    setSavingId(event.id)
    setSavingStatus(nextStatus)
    setActionError(null)
    try {
      await adminApiFetch(`/api/admin/events/${event.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      })
      refresh()
      return true
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not update the event.")
      return false
    } finally {
      setSavingId("")
      setSavingStatus(null)
    }
  }

  function requestStatusChange(event: AdminEvent, nextStatus: EventStatus) {
    if (
      nextStatus === "closed" ||
      nextStatus === "completed" ||
      (event.status === "closed" && nextStatus === "published")
    ) {
      setActionError(null)
      setConfirmation({ event, status: nextStatus })
      return
    }
    void changeStatus(event, nextStatus)
  }

  async function confirmStatusChange() {
    if (!confirmation || savingId) return
    const confirmed = await changeStatus(confirmation.event, confirmation.status)
    if (confirmed) setConfirmation(null)
  }

  function nextAction(event: AdminEvent): { status: EventStatus; label: string } | null {
    if (event.status === "draft") return { status: "published", label: "Publish" }
    if (event.status === "published") return { status: "closed", label: "Close registration" }
    if (event.status === "closed") return { status: "completed", label: "Mark completed" }
    return null
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Events"
        description="Create and manage event details, registration status, capacity, and participation."
        action={
          <div className="flex gap-2">
            <Button variant="outline" className="gap-2" onClick={openFilters}>
              <Filter className="size-4" />
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </Button>
            <Link href="/admin/events/new"><Button className="gap-2"><Plus className="size-4" /> Create event</Button></Link>
          </div>
        }
      />
      <Dialog open={filtersOpen} onOpenChange={setFiltersOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Filter events</DialogTitle>
            <DialogDescription>Search event titles and narrow the list by event status.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="events-search">Search events</Label>
              <Input
                id="events-search"
                value={draftFilters.search}
                onChange={(event) => setDraftFilters((current) => ({ ...current, search: event.target.value }))}
                placeholder="Search event titles"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="events-status">Event status</Label>
              <select
                id="events-status"
                value={draftFilters.status}
                onChange={(event) => setDraftFilters((current) => ({ ...current, status: event.target.value }))}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                <option value="all">All statuses</option>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="closed">Closed</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={resetDraftFilters}>Clear</Button>
            <Button variant="outline" onClick={() => setFiltersOpen(false)}>Cancel</Button>
            <Button onClick={applyFilters}>Apply filters</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
      {error && (
        <div role="alert" className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive">
          {error} <Button variant="link" className="h-auto p-0" onClick={refresh}>Retry</Button>
        </div>
      )}
      {loading && <LoadingIndicator label="Loading events..." />}
      {!loading && !error && events.length === 0 && (
        <div className="rounded-xl border border-dashed px-5 py-10 text-center text-sm text-muted-foreground">
          No matching events. Create an event to get started.
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {events.map((event) => {
          const action = nextAction(event)
          const canReopen = event.status === "closed"
          const fillPercent = event.capacity > 0
            ? Math.min(100, Math.round((event.registrationCount / event.capacity) * 100))
            : 0
          return (
            <Card key={event.id} className="group gap-0 overflow-hidden border-border/80 transition-all hover:-translate-y-0.5 hover:shadow-md">
              <div className="relative overflow-hidden bg-gradient-to-br from-primary/20 via-primary/5 to-muted/70 px-5 pb-5 pt-4">
                <CalendarDays aria-hidden="true" className="absolute -right-3 -top-4 size-28 rotate-12 text-primary/10" />
                <div className="relative flex items-center justify-between gap-2">
                  <span className="rounded-full border border-primary/20 bg-background/70 px-2.5 py-1 text-[11px] font-semibold text-primary">
                    {event.category}
                  </span>
                  <StatusBadge status={statusLabel[event.status]} />
                </div>
                <div className="relative mt-5 min-h-16">
                  <h2 className="line-clamp-2 text-lg font-bold leading-snug tracking-tight">{event.title}</h2>
                  <p className="mt-1 truncate text-xs text-muted-foreground">{event.departmentName}</p>
                </div>
              </div>
              <CardContent className="flex h-full flex-col gap-4 p-4">
                <p className="line-clamp-2 min-h-10 text-sm text-muted-foreground">
                  {event.description || "No event description provided."}
                </p>
                <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/40 p-3 text-xs">
                  <div className="flex min-w-0 items-center gap-2 text-muted-foreground">
                    <CalendarDays className="size-4 shrink-0 text-primary" />
                    <span className="truncate">{displayDate(event.eventDate)}</span>
                  </div>
                  <div className="flex min-w-0 items-center gap-2 text-muted-foreground">
                    <MapPin className="size-4 shrink-0 text-primary" />
                    <span className="truncate">{event.venue}</span>
                  </div>
                  <div className="col-span-2 flex min-w-0 items-center gap-2 text-muted-foreground">
                    <UsersRound className="size-4 shrink-0 text-primary" />
                    <span className="truncate">{teamFormatLabel[event.teamFormat]}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-muted-foreground">Capacity</span>
                    <span className="font-medium tabular-nums">
                      {event.registrationCount.toLocaleString("en-IN")} / {event.capacity.toLocaleString("en-IN")}
                      <span className="ml-1 text-muted-foreground">({fillPercent}%)</span>
                    </span>
                  </div>
                  <div
                    className="h-1.5 overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-label={`${event.title} registration capacity`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={fillPercent}
                  >
                    <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${fillPercent}%` }} />
                  </div>
                </div>
                <div className="mt-auto flex items-center justify-between gap-3 border-t pt-3">
                  <div>
                    <p className="text-[11px] text-muted-foreground">Registration fee</p>
                    <p className="font-semibold">{event.fee === 0 ? "Free" : `₹${event.fee.toLocaleString("en-IN")}`}</p>
                  </div>
                  <Link href={`/admin/events/${event.id}/edit`}>
                    <Button variant="outline" size="sm">Edit details</Button>
                  </Link>
                </div>
                {(action || canReopen) && (
                  <div className="grid gap-2">
                    {canReopen && (
                      <Button
                        className="w-full"
                        disabled={savingId !== ""}
                        onClick={() => requestStatusChange(event, "published")}
                      >
                        <RotateCcw className="mr-2 size-4" />
                        {savingId === event.id && savingStatus === "published" ? "Reopening..." : "Reopen registration"}
                      </Button>
                    )}
                    {action && (
                      <Button
                        className="w-full"
                        disabled={savingId !== ""}
                        variant={
                          event.status === "closed"
                            ? "destructive"
                            : event.status === "published"
                              ? "outline"
                              : "default"
                        }
                        onClick={() => requestStatusChange(event, action.status)}
                      >
                        {savingId === event.id && savingStatus === action.status ? "Saving..." : action.label}
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <p className="text-muted-foreground">Page {data.page} of {data.totalPages} · {data.total} events</p>
          <div className="flex gap-2">
            <Button variant="outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
            <Button variant="outline" disabled={page >= data.totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button>
          </div>
        </div>
      )}
      <Dialog
        open={confirmation !== null}
        onOpenChange={(open) => {
          if (!open && !savingId) {
            setConfirmation(null)
            setActionError(null)
          }
        }}
      >
        {confirmation && (
          <DialogContent role="alertdialog" showCloseButton={false} className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {confirmation.status === "closed"
                  ? `Close registration for ${confirmation.event.title}?`
                  : confirmation.status === "published"
                    ? `Reopen registration for ${confirmation.event.title}?`
                    : `Mark ${confirmation.event.title} as completed?`}
              </DialogTitle>
              <DialogDescription>
                {confirmation.status === "closed"
                  ? "New participants will no longer be able to register. Existing registrations and payment records will be preserved."
                  : confirmation.status === "published"
                    ? "This will allow new participants to register again. Existing registrations and payment records will be preserved. The registration deadline must still be in the future; update the event details first if it has expired."
                    : "Confirm that this event or competition has finished and its results are final. Marking it completed is permanent; its status cannot be changed afterward."}
              </DialogDescription>
            </DialogHeader>
            {confirmation.status === "published" && (
              <Link
                href={`/admin/events/${confirmation.event.id}/edit`}
                className="text-sm font-medium text-primary underline underline-offset-4"
              >
                Edit event details or registration deadline
              </Link>
            )}
            {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
            <DialogFooter>
              <Button
                variant="outline"
                disabled={savingId !== ""}
                onClick={() => {
                  setConfirmation(null)
                  setActionError(null)
                }}
              >
                Cancel
              </Button>
              <Button
                variant={confirmation.status === "published" ? "default" : "destructive"}
                disabled={savingId !== ""}
                onClick={() => void confirmStatusChange()}
              >
                {savingId === confirmation.event.id && savingStatus === confirmation.status
                  ? "Saving..."
                  : confirmation.status === "closed"
                    ? "Close registration"
                    : confirmation.status === "published"
                      ? "Reopen registration"
                      : "Mark completed"}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  )
}
