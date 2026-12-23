import "server-only"

import { NextResponse } from "next/server"
import {
  authenticateCoordinatorRequest,
  isSupabaseAdminConfigured,
} from "@/lib/supabase-admin"
import { reportUnexpectedError } from "@/lib/event-admin-api"

export type CoordinatorAccess =
  | { ok: true; userId: string; coordinatorId: string; eventIds: string[] }
  | { ok: false; response: NextResponse }

export async function withCoordinator(
  request: Request,
  context: string,
  handler: (userId: string, coordinatorId: string, eventIds: string[]) => Promise<Response>
): Promise<Response> {
  if (!isSupabaseAdminConfigured) {
    return NextResponse.json(
      { error: "Coordinator access is unavailable right now." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } }
    )
  }

  const access = await authenticateCoordinatorRequest(request)
  if (!access.ok) {
    return NextResponse.json(
      { error: access.error },
      { status: access.status, headers: { "Cache-Control": "private, no-store" } }
    )
  }

  try {
    return await handler(access.userId, access.coordinatorId, access.eventIds)
  } catch (error) {
    return reportUnexpectedError(error, context)
  }
}
