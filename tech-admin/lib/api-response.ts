import { NextResponse } from "next/server"
import { SupabaseSchemaMissingError } from "@/lib/db-errors"

const UNAVAILABLE_MESSAGE =
  "This feature is unavailable right now. Please contact the institute."

export type ApiFailure = { error: string; status: number; retryable: boolean }

/**
 * Maps a thrown error to the status and user-facing message a route should
 * return.
 *
 * The point of doing this centrally is that an unrun migration is an
 * operator-fixable 503 with an actionable log line, not a 500 that tells the
 * user to retry a request which can never succeed. Unknown errors still log the
 * full cause server-side but never leak internals to the client.
 */
export function describeApiFailure(err: unknown, context: string): ApiFailure {
  if (err instanceof SupabaseSchemaMissingError) {
    console.error(`[${context}] ${err.message}`)
    return {
      status: 503,
      error: `${UNAVAILABLE_MESSAGE} (database not migrated)`,
      retryable: false,
    }
  }

  console.error(`[${context}] unexpected failure:`, err)
  return {
    status: 500,
    error: "Something went wrong on our end. Please try again.",
    retryable: true,
  }
}

/** Builds the JSON response for a failure described by {@link describeApiFailure}. */
export function failureResponse(failure: ApiFailure) {
  return NextResponse.json(
    { error: failure.error, retryable: failure.retryable },
    {
      status: failure.status,
      headers: failure.retryable ? { "Retry-After": "5" } : undefined,
    }
  )
}

/** Convenience wrapper: describe and respond in one call. */
export function respondWithFailure(err: unknown, context: string) {
  return failureResponse(describeApiFailure(err, context))
}
