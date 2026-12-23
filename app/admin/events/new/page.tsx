import { EventEditorForm } from "@/components/admin/event-editor-form"

export default async function NewEventPage({
  searchParams,
}: {
  searchParams: Promise<{ departmentId?: string }>
}) {
  const { departmentId } = await searchParams
  return <EventEditorForm initialDepartmentId={departmentId} />
}
