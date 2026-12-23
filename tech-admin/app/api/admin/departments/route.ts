import { NextResponse } from "next/server"
import {
  bodyText,
  databaseErrorResponse,
  noStoreJson,
  readJsonObject,
  withEventAdmin,
} from "@/lib/event-admin-api"
import { supabaseAdmin } from "@/lib/supabase-admin"
import type { Department } from "@/lib/event-management"

type DepartmentRow = {
  id: string
  name: string
  events: { count: number }[]
}

export async function GET(request: Request) {
  return withEventAdmin(request, "admin departments", async () => {
    const { data, error } = await supabaseAdmin
      .from("departments")
      .select("id,name,events(count)")
      .order("name", { ascending: true })

    if (error) return databaseErrorResponse(error, "admin departments")

    const items: Department[] = ((data ?? []) as DepartmentRow[]).map((department) => ({
      id: department.id,
      name: department.name,
      eventCount: department.events[0]?.count ?? 0,
    }))

    return noStoreJson({ items })
  })
}

export async function POST(request: Request) {
  return withEventAdmin(request, "admin departments", async () => {
    const parsed = await readJsonObject(request)
    if (!parsed.ok) return parsed.response

    const name = bodyText(parsed.body, "name")
    if (!name || name.length > 120) {
      return NextResponse.json({ error: "Enter a department name up to 120 characters." }, { status: 400 })
    }

    const { data, error } = await supabaseAdmin
      .from("departments")
      .insert({ name })
      .select("id,name")
      .single()

    if (error) return databaseErrorResponse(error, "admin departments")
    return noStoreJson({ item: { ...data, eventCount: 0 } satisfies Department }, 201)
  })
}

export async function PATCH(request: Request) {
  return withEventAdmin(request, "admin departments", async () => {
    const parsed = await readJsonObject(request)
    if (!parsed.ok) return parsed.response

    const id = bodyText(parsed.body, "id")
    const name = bodyText(parsed.body, "name")
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      return NextResponse.json({ error: "Choose a valid department." }, { status: 400 })
    }
    if (!name || name.length > 120) {
      return NextResponse.json({ error: "Enter a valid department name." }, { status: 400 })
    }

    const { data, error } = await supabaseAdmin
      .from("departments")
      .update({ name })
      .eq("id", id)
      .select("id,name,events(count)")
      .maybeSingle()

    if (error) return databaseErrorResponse(error, "admin departments")
    if (!data) return NextResponse.json({ error: "Department not found." }, { status: 404 })

    const row = data as DepartmentRow
    return noStoreJson({
      item: {
        id: row.id,
        name: row.name,
        eventCount: row.events[0]?.count ?? 0,
      } satisfies Department,
    })
  })
}
