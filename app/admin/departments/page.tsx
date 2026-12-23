"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Building2, MoreHorizontal, Pencil, Plus } from "lucide-react"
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { adminApiFetch, useAdminApi } from "@/lib/admin-api-client"
import type { Department } from "@/lib/event-management"

type DepartmentResponse = { items: Department[] }

export default function DepartmentsPage() {
  const router = useRouter()
  const { data, loading, error, refresh } = useAdminApi<DepartmentResponse>("/api/admin/departments")
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState("")
  const [name, setName] = useState("")
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const departments = data?.items ?? []

  function editDepartment(department: Department) {
    setFormOpen(true)
    setEditingId(department.id)
    setName(department.name)
    setFormError(null)
  }

  function clearForm() {
    setFormOpen(false)
    setEditingId("")
    setName("")
    setFormError(null)
  }

  async function submitDepartment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setFormError(null)
    try {
      await adminApiFetch("/api/admin/departments", {
        method: editingId ? "PATCH" : "POST",
        body: JSON.stringify({ id: editingId || undefined, name }),
      })
      clearForm()
      refresh()
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not save the department.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Departments"
        description="Organize events by department. Each event can be assigned to any department."
        action={
          <Button
            className="gap-2"
            onClick={() => {
              setEditingId("")
              setName("")
              setFormError(null)
              setFormOpen(true)
            }}
          >
            <Plus className="size-4" /> Add department
          </Button>
        }
      />

      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!open && saving) return
          if (open) setFormOpen(true)
          else clearForm()
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <form className="space-y-5" onSubmit={submitDepartment}>
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit department" : "Add department"}</DialogTitle>
              <DialogDescription>
                Add a department name. Coordinators can be assigned from the Coordinators page.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="department-name">Department name</Label>
                <Input id="department-name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={120} />
              </div>
            </div>
            {formError && <p role="alert" className="mt-3 text-sm text-destructive">{formError}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" disabled={saving} onClick={clearForm}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="gap-2">
                {editingId ? <Pencil className="size-4" /> : <Plus className="size-4" />}
                {saving ? "Saving..." : editingId ? "Save changes" : "Create department"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {error && (
        <div role="alert" className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive">
          {error} <Button variant="link" className="h-auto p-0" onClick={refresh}>Retry</Button>
        </div>
      )}
      {loading && <LoadingIndicator label="Loading departments..." />}
      {!loading && !error && departments.length === 0 && (
        <div className="rounded-xl border border-dashed px-5 py-10 text-center text-sm text-muted-foreground">
          No departments yet. Add one to organize events.
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {departments.map((department) => (
          <Card key={department.id}>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="rounded-xl bg-primary/10 p-2.5 text-primary"><Building2 className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold">{department.name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {department.eventCount} event{department.eventCount === 1 ? "" : "s"}
                  </p>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger aria-label={`Actions for ${department.name}`}>
                    <MoreHorizontal className="size-4" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent side="bottom" align="end">
                    <DropdownMenuItem
                      onClick={() => router.push(`/admin/events/new?departmentId=${encodeURIComponent(department.id)}`)}
                    >
                      Add event
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => editDepartment(department)}>
                      Edit department
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
