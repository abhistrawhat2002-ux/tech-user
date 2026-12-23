"use client"

import { useState } from "react"
import { Download, Filter, RotateCw } from "lucide-react"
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
import { adminApiDownload, useAdminApi } from "@/lib/admin-api-client"
import type { AdminEvent, Department, EventPayment, PagedResult } from "@/lib/event-management"

type PaymentsResponse = PagedResult<EventPayment>
type EventsResponse = PagedResult<AdminEvent>
type DepartmentsResponse = { items: Department[] }
type PaymentFilters = {
  search: string
  status: string
  eventId: string
  departmentId: string
  fromDate: string
  toDate: string
}

const EMPTY_FILTERS: PaymentFilters = {
  search: "",
  status: "all",
  eventId: "all",
  departmentId: "all",
  fromDate: "",
  toDate: "",
}

function formatDateTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function statusLabel(status: string) {
  if (status === "not_required") return "not required"
  return status
}

export default function PaymentsPage() {
  const [filters, setFilters] = useState<PaymentFilters>(EMPTY_FILTERS)
  const [draftFilters, setDraftFilters] = useState<PaymentFilters>(EMPTY_FILTERS)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [filterError, setFilterError] = useState("")
  const [page, setPage] = useState(1)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  const eventOptions = useAdminApi<EventsResponse>("/api/admin/events?page=1")
  const departmentOptions = useAdminApi<DepartmentsResponse>("/api/admin/departments")

  const params = new URLSearchParams({
    page: String(page),
    status: filters.status,
    eventId: filters.eventId,
    departmentId: filters.departmentId,
    fromDate: filters.fromDate,
    toDate: filters.toDate,
  })
  if (filters.search) params.set("search", filters.search)
  const { data, loading, error, refresh } = useAdminApi<PaymentsResponse>(`/api/admin/payments?${params}`)
  const payments = data?.items ?? []
  const activeFilterCount = [
    Boolean(filters.search),
    filters.status !== "all",
    filters.eventId !== "all",
    filters.departmentId !== "all",
    Boolean(filters.fromDate),
    Boolean(filters.toDate),
  ].filter(Boolean).length

  function openFilters() {
    setDraftFilters(filters)
    setFilterError("")
    setFiltersOpen(true)
  }

  function clearDraftFilters() {
    setDraftFilters(EMPTY_FILTERS)
    setFilterError("")
  }

  function applyFilters() {
    if (draftFilters.fromDate && draftFilters.toDate && draftFilters.fromDate > draftFilters.toDate) {
      setFilterError("The start date must be on or before the end date.")
      return
    }
    setFilters({ ...draftFilters, search: draftFilters.search.trim() })
    setPage(1)
    setFilterError("")
    setFiltersOpen(false)
  }

  function updateDraft<K extends keyof PaymentFilters>(key: K, value: PaymentFilters[K]) {
    setDraftFilters((current) => ({ ...current, [key]: value }))
    setFilterError("")
  }

  async function exportCsv() {
    setExporting(true)
    setExportError(null)
    try {
      const exportParams = new URLSearchParams(params)
      exportParams.set("format", "csv")
      await adminApiDownload(`/api/admin/payments?${exportParams}`, "event-payments.csv")
    } catch (exportError) {
      setExportError(exportError instanceof Error ? exportError.message : "Could not export transactions.")
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Payments"
        description="All Cashfree payment transactions and their current status."
        action={
          <div className="flex gap-2">
            <Button variant="outline" className="gap-2" onClick={openFilters}>
              <Filter className="size-4" />
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </Button>
            <Button variant="outline" className="gap-2" onClick={refresh} disabled={loading}>
              <RotateCw className={`size-4 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <Button variant="outline" className="gap-2" onClick={exportCsv} disabled={exporting}>
              <Download className="size-4" />{exporting ? "Exporting..." : "Export CSV"}
            </Button>
          </div>
        }
      />

      <Dialog open={filtersOpen} onOpenChange={setFiltersOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Filter payments</DialogTitle>
            <DialogDescription>Search transactions and narrow results by status, event, department, or date.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="payments-search">Search</Label>
              <Input
                id="payments-search"
                value={draftFilters.search}
                onChange={(event) => updateDraft("search", event.target.value)}
                placeholder="Participant, email, transaction or Cashfree order ID"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="payments-status">Payment status</Label>
              <select id="payments-status" value={draftFilters.status} onChange={(event) => updateDraft("status", event.target.value)} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm">
                <option value="all">All statuses</option>
                <option value="success">Success</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
                <option value="expired">Expired</option>
                <option value="not_required">No payment required</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="payments-event">Event</Label>
              <select id="payments-event" value={draftFilters.eventId} onChange={(event) => updateDraft("eventId", event.target.value)} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm">
                <option value="all">All events</option>
                {(eventOptions.data?.items ?? []).map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="payments-department">Department</Label>
              <select id="payments-department" value={draftFilters.departmentId} onChange={(event) => updateDraft("departmentId", event.target.value)} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm">
                <option value="all">All departments</option>
                {(departmentOptions.data?.items ?? []).map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="payments-from-date">From date</Label>
              <Input id="payments-from-date" type="date" value={draftFilters.fromDate} onChange={(event) => updateDraft("fromDate", event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="payments-to-date">To date</Label>
              <Input id="payments-to-date" type="date" value={draftFilters.toDate} onChange={(event) => updateDraft("toDate", event.target.value)} />
            </div>
          </div>
          {filterError && <p role="alert" className="text-sm text-destructive">{filterError}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={clearDraftFilters}>Clear</Button>
            <Button variant="outline" onClick={() => setFiltersOpen(false)}>Cancel</Button>
            <Button onClick={applyFilters}>Apply filters</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {(eventOptions.loading || departmentOptions.loading) && (
        <LoadingIndicator label="Loading event and department filters..." />
      )}
      {(eventOptions.error || departmentOptions.error) && (
        <p role="alert" className="text-sm text-destructive">{eventOptions.error ?? departmentOptions.error}</p>
      )}
      {exportError && <p role="alert" className="text-sm text-destructive">{exportError}</p>}
      {error && (
        <div role="alert" className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive">
          {error} <Button variant="link" className="h-auto p-0" onClick={refresh}>Retry</Button>
        </div>
      )}

      <Card>
        <CardContent className="overflow-x-auto">
          {loading ? (
            <LoadingIndicator label="Loading transactions..." className="justify-center py-8" />
          ) : payments.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No matching transactions.</p>
          ) : (
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b text-xs text-muted-foreground">
                <tr>
                  <th className="py-3 pr-3 font-medium">Transaction</th>
                  <th className="py-3 pr-3 font-medium">Participant</th>
                  <th className="py-3 pr-3 font-medium">Event</th>
                  <th className="py-3 pr-3 font-medium">Amount</th>
                  <th className="py-3 pr-3 font-medium">Status</th>
                  <th className="py-3 text-right font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id} className="border-b last:border-0">
                    <td className="max-w-64 py-3 pr-3">
                      <p className="truncate font-mono text-xs" title={payment.transactionId ?? undefined}>
                        {payment.transactionId || "—"}
                      </p>
                      {payment.cashfreeOrderId && (
                        <p className="truncate font-mono text-[10px] text-muted-foreground" title={payment.cashfreeOrderId}>
                          Order: {payment.cashfreeOrderId}
                        </p>
                      )}
                      <p className="mt-1 flex flex-wrap items-center gap-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                        <span className="rounded-full border px-1.5 py-0.5">
                          {payment.paymentProvider === "cashfree" ? "Cashfree" : "Manual"}
                        </span>
                        {payment.paymentMethod && <span className="normal-case">{payment.paymentMethod}</span>}
                      </p>
                    </td>
                    <td className="max-w-56 py-3 pr-3">
                      <p className="truncate font-medium" title={payment.participantName}>{payment.participantName}</p>
                      <p className="truncate text-xs text-muted-foreground" title={payment.participantEmail}>{payment.participantEmail}</p>
                    </td>
                    <td className="max-w-56 py-3 pr-3">
                      <p className="truncate" title={payment.eventTitle}>{payment.eventTitle}</p>
                      <p className="truncate text-xs text-muted-foreground" title={payment.departmentName}>{payment.departmentName}</p>
                    </td>
                    <td className="whitespace-nowrap py-3 pr-3 font-medium">₹{payment.amount.toLocaleString("en-IN")}</td>
                    <td className="py-3 pr-3"><StatusBadge status={statusLabel(payment.status)} /></td>
                    <td className="whitespace-nowrap py-3 text-right text-xs text-muted-foreground">{formatDateTime(payment.date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {data && (
        <div className="flex items-center justify-between text-sm">
          <p className="text-muted-foreground">
            {data.total} transaction{data.total === 1 ? "" : "s"} · Page {data.page} of {data.totalPages}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" disabled={loading || data.page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
            <Button variant="outline" disabled={loading || data.page >= data.totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button>
          </div>
        </div>
      )}
    </div>
  )
}
