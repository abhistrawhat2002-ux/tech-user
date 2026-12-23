"use client"

import Link from "next/link"
import { useMemo, useState, type FormEvent } from "react"
import { CalendarDays, Check, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react"
import { AdminPageHeader } from "@/components/admin/event-admin-ui"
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { adminApiFetch, useAdminApi } from "@/lib/admin-api-client"
import type { Coordinator, CoordinatorEventOption } from "@/lib/event-management"

type CoordinatorResponse = { items: Coordinator[]; events: CoordinatorEventOption[] }
const EMPTY_COORDINATORS: Coordinator[] = []
const EMPTY_EVENTS: CoordinatorEventOption[] = []

function displayDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

export default function CoordinatorsPage() {
  const coordinatorsApi = useAdminApi<CoordinatorResponse>("/api/admin/coordinators")
  const [query, setQuery] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [eventSheetOpen, setEventSheetOpen] = useState(false)
  const [eventQuery, setEventQuery] = useState("")
  const [editingCoordinator, setEditingCoordinator] = useState<Coordinator | null>(null)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [eventId, setEventId] = useState("")
  const [saving, setSaving] = useState(false)
  const [removingId, setRemovingId] = useState("")
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const coordinators = coordinatorsApi.data?.items ?? EMPTY_COORDINATORS
  const events = coordinatorsApi.data?.events ?? EMPTY_EVENTS
  const eventById = useMemo(() => new Map(events.map((event) => [event.id, event])), [events])
  const selectedEvent = eventById.get(eventId)
  const filteredCoordinators = useMemo(() => {
    const search = query.trim().toLowerCase()
    return coordinators.filter((coordinator) =>
      `${coordinator.fullName} ${coordinator.email} ${eventById.get(coordinator.eventId ?? "")?.title ?? ""}`
        .toLowerCase().includes(search),
    )
  }, [coordinators, eventById, query])
  const filteredEvents = useMemo(() => {
    const search = eventQuery.trim().toLowerCase()
    return events.filter((event) =>
      `${event.title} ${event.departmentName} ${event.status}`.toLowerCase().includes(search),
    )
  }, [eventQuery, events])

  function closeDialog() {
    setDialogOpen(false)
    setEventSheetOpen(false)
    setEditingCoordinator(null)
    setName("")
    setEmail("")
    setPassword("")
    setEventId("")
    setEventQuery("")
    setActionError(null)
  }

  function openCreateDialog() {
    setEditingCoordinator(null)
    setName("")
    setEmail("")
    setPassword("")
    setEventId("")
    setEventQuery("")
    setActionError(null)
    setNotice(null)
    setDialogOpen(true)
  }

  function openEditDialog(coordinator: Coordinator) {
    setEditingCoordinator(coordinator)
    setName(coordinator.fullName)
    setEmail(coordinator.email)
    setEventId(coordinator.eventId ?? "")
    setEventQuery("")
    setActionError(null)
    setNotice(null)
    setDialogOpen(true)
  }

  async function submitCoordinator(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!eventId) {
      setActionError("Select one event for this coordinator.")
      return
    }

    setSaving(true)
    setActionError(null)
    setNotice(null)
    try {
      if (editingCoordinator) {
        await adminApiFetch("/api/admin/coordinators", {
          method: "PATCH",
          body: JSON.stringify({
            coordinatorId: editingCoordinator.id,
            name,
            email,
            eventId,
          }),
        })
        setNotice(`Coordinator details updated for ${name}.`)
      } else {
        await adminApiFetch("/api/admin/coordinators", {
          method: "POST",
          body: JSON.stringify({ name, email, password, eventId }),
        })
        setNotice("Coordinator account created and assigned to the selected event.")
      }
      closeDialog()
      coordinatorsApi.refresh()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not save coordinator event assignments.")
    } finally {
      setSaving(false)
    }
  }

  async function removeCoordinator(coordinator: Coordinator) {
    if (!window.confirm(
      `Remove ${coordinator.fullName}? This permanently deletes their login and revokes access to the assigned event.`,
    )) return

    setRemovingId(coordinator.id)
    setActionError(null)
    setNotice(null)
    try {
      await adminApiFetch("/api/admin/coordinators", {
        method: "DELETE",
        body: JSON.stringify({ coordinatorId: coordinator.id }),
      })
      setNotice(`${coordinator.fullName} and their login were removed.`)
      coordinatorsApi.refresh()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not remove the coordinator.")
    } finally {
      setRemovingId("")
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Coordinators"
        description="Each coordinator can manage one event and only access its participants and results."
        action={
          <div className="flex gap-2">
            <Link href="/admin/events"><Button variant="outline">Manage events</Button></Link>
            <Button className="gap-2" onClick={openCreateDialog} disabled={coordinatorsApi.loading || events.length === 0}>
              <Plus className="size-4" /> Add coordinator
            </Button>
          </div>
        }
      />

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open && saving) return
          if (open) setDialogOpen(true)
          else closeDialog()
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <form className="space-y-5" onSubmit={submitCoordinator}>
            <DialogHeader>
              <DialogTitle>{editingCoordinator ? "Edit coordinator" : "Add coordinator"}</DialogTitle>
              <DialogDescription>
                {editingCoordinator
                  ? `Update ${editingCoordinator.fullName}'s details and assigned event.`
                  : "Create a Supabase login and assign one event to this coordinator."}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="coordinator-name">Full name</Label>
                <Input
                  id="coordinator-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  required
                  maxLength={160}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="coordinator-email">Email</Label>
                <Input
                  id="coordinator-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  required
                  maxLength={320}
                />
              </div>
              {!editingCoordinator && (
                <div className="space-y-2">
                  <Label htmlFor="coordinator-password">Password</Label>
                  <Input
                    id="coordinator-password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    maxLength={200}
                  />
                  <p className="text-xs text-muted-foreground">At least 6 characters. Share it with the coordinator securely.</p>
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="coordinator-event-selection">Assigned event</Label>
              {events.length === 0 ? (
                <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                  Create an event before assigning a coordinator.
                </p>
              ) : (
                <Button
                  id="coordinator-event-selection"
                  type="button"
                  variant="outline"
                  className="w-full justify-between"
                  onClick={() => setEventSheetOpen(true)}
                >
                  <span className="truncate">
                    {selectedEvent?.title ?? "Select one event"}
                  </span>
                  <CalendarDays className="size-4 shrink-0" />
                </Button>
              )}
              {selectedEvent && (
                <p className="text-xs text-muted-foreground">
                  {selectedEvent.departmentName} · {displayDate(selectedEvent.eventDate)}
                </p>
              )}
            </div>
            {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" disabled={saving} onClick={closeDialog}>Cancel</Button>
              <Button type="submit" disabled={saving || !eventId}>
                {saving ? "Saving..." : editingCoordinator ? "Save changes" : "Create coordinator"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Sheet open={eventSheetOpen} onOpenChange={setEventSheetOpen}>
        <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-xl">
          <SheetHeader className="border-b pr-12">
            <SheetTitle>Select one event</SheetTitle>
            <SheetDescription>
              A coordinator can be assigned to only one event. Selecting another event replaces the current selection.
            </SheetDescription>
          </SheetHeader>
          <div className="border-b p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={eventQuery}
                onChange={(event) => setEventQuery(event.target.value)}
                placeholder="Search events"
                aria-label="Search events to assign"
                className="pl-9"
              />
            </div>
          </div>
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
            {filteredEvents.map((event) => {
              const selected = event.id === eventId
              return (
                <button
                  key={event.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setEventId(event.id)
                    setEventSheetOpen(false)
                  }}
                  className={`flex w-full items-center justify-between gap-4 rounded-lg border p-3 text-left transition-colors ${
                    selected ? "border-primary bg-primary/5" : "hover:bg-muted/60"
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{event.title}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {event.departmentName} · {displayDate(event.eventDate)} · {event.status}
                    </span>
                  </span>
                  <span className={`flex size-6 shrink-0 items-center justify-center rounded-full border ${
                    selected ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40"
                  }`}>
                    {selected && <Check className="size-4" />}
                  </span>
                </button>
              )
            })}
            {filteredEvents.length === 0 && (
              <p className="py-10 text-center text-sm text-muted-foreground">No matching events.</p>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <div className="max-w-md">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search coordinators or events"
          aria-label="Search coordinators or assigned events"
        />
      </div>

      {notice && <p role="status" className="text-sm text-primary">{notice}</p>}
      {actionError && !dialogOpen && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
      {coordinatorsApi.error && (
        <div role="alert" className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive">
          {coordinatorsApi.error}
          <Button variant="link" className="ml-2 h-auto p-0" onClick={coordinatorsApi.refresh}>Retry</Button>
        </div>
      )}
      {coordinatorsApi.loading && <LoadingIndicator label="Loading coordinator accounts and events..." />}
      {!coordinatorsApi.loading && !coordinatorsApi.error && filteredCoordinators.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            {coordinators.length
              ? "No coordinators match your search."
              : events.length
                ? "No coordinator accounts yet. Add one and assign its events."
                : "Create an event before adding a coordinator account."}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        {filteredCoordinators.map((coordinator) => (
          <Card key={coordinator.id}>
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold">{coordinator.fullName}</h2>
                <p className="mt-1 break-all text-sm text-muted-foreground">{coordinator.email}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {coordinator.eventId && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                      <CalendarDays className="size-3" />
                      {eventById.get(coordinator.eventId)?.title ?? "Unavailable event"}
                    </span>
                  )}
                  {!coordinator.eventId && (
                    <span className="text-xs text-destructive">No events assigned</span>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button variant="outline" size="sm" disabled={removingId !== ""} onClick={() => openEditDialog(coordinator)}>
                  <Pencil className="size-4" />
                  Edit
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={removingId !== ""}
                  onClick={() => void removeCoordinator(coordinator)}
                >
                  {removingId === coordinator.id
                    ? <Loader2 className="size-4 animate-spin" />
                    : <Trash2 className="size-4" />}
                  {removingId === coordinator.id ? "Removing..." : "Remove"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
