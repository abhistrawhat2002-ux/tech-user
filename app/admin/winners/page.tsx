"use client"

import { useMemo, useState } from "react"
import { Loader2, RefreshCw, Trophy } from "lucide-react"
import { AdminPageHeader, StatusBadge } from "@/components/admin/event-admin-ui"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { LoadingIndicator } from "@/components/ui/loading-indicator"
import { adminApiFetch, useAdminApi } from "@/lib/admin-api-client"
import type { EventWinner } from "@/lib/event-management"

type Winner = EventWinner & { eventStatus: string }
type WinnersResponse = { items: Winner[] }
type WinnerGroup = {
  eventId: string
  eventTitle: string
  eventDate: string
  eventStatus: string
  winners: Winner[]
}

export default function WinnersPage() {
  const winnersApi = useAdminApi<WinnersResponse>("/api/admin/winners")
  const [publishingEventId, setPublishingEventId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const groups = useMemo(() => {
    const byEvent = new Map<string, WinnerGroup>()
    for (const winner of winnersApi.data?.items ?? []) {
      let group = byEvent.get(winner.eventId)
      if (!group) {
        group = {
          eventId: winner.eventId,
          eventTitle: winner.eventTitle,
          eventDate: winner.eventDate,
          eventStatus: winner.eventStatus,
          winners: [],
        }
        byEvent.set(winner.eventId, group)
      }
      group.winners.push(winner)
    }
    return [...byEvent.values()].sort((a, b) => b.eventDate.localeCompare(a.eventDate))
  }, [winnersApi.data?.items])

  async function publishWinners(group: WinnerGroup) {
    const drafts = group.winners.filter((winner) => winner.status === "draft")
    if (group.eventStatus !== "completed" || drafts.length === 0) return

    setPublishingEventId(group.eventId)
    setActionError(null)
    setNotice(null)
    try {
      const result = await adminApiFetch<{ published: number }>("/api/admin/winners", {
        method: "PATCH",
        body: JSON.stringify({ eventId: group.eventId, status: "published" }),
      })
      setNotice(`${result.published} winner${result.published === 1 ? "" : "s"} published for ${group.eventTitle}.`)
      winnersApi.refresh()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not publish winners.")
    } finally {
      setPublishingEventId(null)
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Winners"
        description="Review calculated results for every event and publish completed-event winners to participants."
        action={
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => {
              setActionError(null)
              setNotice(null)
              winnersApi.refresh()
            }}
          >
            <RefreshCw className="size-4" /> Refresh
          </Button>
        }
      />

      {actionError && (
        <p role="alert" className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">
          {actionError}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
          {notice}
        </p>
      )}

      {winnersApi.loading ? (
        <LoadingIndicator label="Loading event winners..." />
      ) : winnersApi.error ? (
        <p role="alert" className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">
          {winnersApi.error}
        </p>
      ) : groups.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Trophy className="mx-auto size-9 text-muted-foreground" />
            <p className="mt-3 font-medium">No winners calculated yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Calculated results will appear here as soon as a coordinator saves them.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          {groups.map((group) => {
            const draftCount = group.winners.filter((winner) => winner.status === "draft").length
            return (
              <Card key={group.eventId}>
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <CardTitle className="truncate text-base">{group.eventTitle}</CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {group.eventDate || "Event date unavailable"} · {group.winners.length} winner result{group.winners.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={group.eventStatus} />
                    {draftCount > 0 && group.eventStatus === "completed" && (
                      <Button
                        variant="secondary"
                        onClick={() => void publishWinners(group)}
                        disabled={publishingEventId !== null}
                      >
                        {publishingEventId === group.eventId && <Loader2 className="size-4 animate-spin" />}
                        Publish {draftCount} draft{draftCount === 1 ? "" : "s"}
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-sm">
                      <thead className="border-b text-xs text-muted-foreground">
                        <tr>
                          <th className="py-3 pr-4 font-medium">Place</th>
                          <th className="py-3 pr-4 font-medium">Winner</th>
                          <th className="py-3 pr-4 font-medium">Award</th>
                          <th className="py-3 pr-4 text-right font-medium">Total score</th>
                          <th className="py-3 text-right font-medium">Visibility</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.winners.map((winner) => (
                          <tr key={winner.id} className="border-b last:border-0">
                            <td className="py-3 pr-4 font-semibold">#{winner.position}</td>
                            <td className="py-3 pr-4">
                              <p className="font-medium">{winner.participantName}</p>
                              <p className="text-xs text-muted-foreground">{winner.participantEmail}</p>
                            </td>
                            <td className="py-3 pr-4">{winner.awardTitle ?? `Place ${winner.position}`}</td>
                            <td className="py-3 pr-4 text-right">{winner.totalScore === null ? "—" : winner.totalScore.toFixed(2)}</td>
                            <td className="py-3 text-right"><StatusBadge status={winner.status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {draftCount > 0 && group.eventStatus !== "completed" && (
                    <p className="mt-3 text-sm text-muted-foreground">
                      Draft winners can be published after the event is marked completed.
                    </p>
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
