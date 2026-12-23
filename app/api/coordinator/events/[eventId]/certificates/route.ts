import { NextResponse } from "next/server"
import {
  bodyText,
  databaseErrorResponse,
  isUuid,
  noStoreJson,
  readJsonObject,
} from "@/lib/event-admin-api"
import { withCoordinator } from "@/lib/coordinator-api"
import { isCertificateType, toCertificateItem, type CertificateRow } from "@/lib/certificate-api"
import { supabaseAdmin } from "@/lib/supabase-admin"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  return withCoordinator(request, "coordinator event certificates", async (_userId, _coordinatorId, eventIds) => {
    const { eventId } = await params
    if (!isUuid(eventId)) return NextResponse.json({ error: "Choose a valid event." }, { status: 400 })
    if (!eventIds.includes(eventId)) {
      return NextResponse.json({ error: "Event is not assigned to your coordinator account." }, { status: 404 })
    }

    const { data, error } = await supabaseAdmin
      .from("event_certificates")
      .select("id,event_id,registration_id,certificate_type,winner_position,status,published_at,event_registrations!inner(participant_name,participant_email,team_name)")
      .eq("event_id", eventId)
      .order("certificate_type", { ascending: true })
      .order("winner_position", { ascending: true })
      .order("created_at", { ascending: true })

    if (error) return databaseErrorResponse(error, "coordinator event certificates")
    return noStoreJson({ items: ((data ?? []) as CertificateRow[]).map(toCertificateItem) })
  })
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  return withCoordinator(request, "coordinator event certificate action", async (_userId, _coordinatorId, eventIds) => {
    const { eventId } = await params
    if (!isUuid(eventId)) return NextResponse.json({ error: "Choose a valid event." }, { status: 400 })
    if (!eventIds.includes(eventId)) {
      return NextResponse.json({ error: "Event is not assigned to your coordinator account." }, { status: 404 })
    }

    const parsed = await readJsonObject(request)
    if (!parsed.ok) return parsed.response
    const action = bodyText(parsed.body, "action")
    const certificateType = bodyText(parsed.body, "certificateType")
    if (action !== "generate" && action !== "publish") {
      return NextResponse.json({ error: "Choose generate or publish." }, { status: 400 })
    }
    if (!isCertificateType(certificateType)) {
      return NextResponse.json({ error: "Choose participation or winner certificates." }, { status: 400 })
    }

    const { data, error } = await supabaseAdmin.rpc(
      action === "generate" ? "generate_event_certificates" : "publish_event_certificates",
      { p_event_id: eventId, p_certificate_type: certificateType },
    )
    if (error) {
      if (error.code === "22023") return NextResponse.json({ error: error.message }, { status: 409 })
      return databaseErrorResponse(error, `coordinator ${certificateType} certificate ${action}`)
    }

    const count = Number(data ?? 0)
    return noStoreJson(action === "generate" ? { generated: count } : { published: count })
  })
}
