export type AuthRole = "admin" | "coordinator"

/** Canonical sign-in page for each organizer portal. */
export const ROLE_LOGIN: Record<AuthRole, string> = {
  admin: "/auth/admin/login",
  coordinator: "/auth/coordinator/login",
}

/** Canonical landing page for each organizer portal. */
export const ROLE_HOME: Record<AuthRole, string> = {
  admin: "/admin/dashboard",
  coordinator: "/coordinator/dashboard",
}

/**
 * Portal that owns a protected path, or null when the path is public.
 * This is the single source of truth shared by proxy, layouts and the client
 * guard, so a route can never be protected under one role and linked from another.
 */
export function portalForPath(pathname: string): AuthRole | null {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return "admin"
  if (pathname === "/coordinator" || pathname.startsWith("/coordinator/")) return "coordinator"
  return null
}

export function isAuthPath(pathname: string): boolean {
  return (
    pathname === "/auth/login" ||
    pathname === "/auth/admin" ||
    pathname.startsWith("/auth/admin/") ||
    pathname === "/auth/coordinator" ||
    pathname.startsWith("/auth/coordinator/")
  )
}

function safeNextPath(next: string | null): string {
  if (!next) return ""
  // Only same-origin absolute paths, so a crafted ?next= cannot bounce a signed-in
  // user to an external site through the login redirect.
  if (!next.startsWith("/") || next.startsWith("//")) return ""
  return next
}

/** Builds the sign-in URL for a portal, preserving where the user was heading. */
export function buildLoginUrl(origin: string, role: AuthRole, next?: string | null): URL {
  const url = new URL(ROLE_LOGIN[role], origin)
  const target = safeNextPath(next ?? null)
  if (target) url.searchParams.set("next", target)
  return url
}

/**
 * Resolves the post-login destination, honoring only same-portal paths.
 */
export function resolvePostLoginPath(role: AuthRole, next?: string | null): string {
  const target = safeNextPath(next ?? null)
  if (target && portalForPath(target) === role) return target
  return ROLE_HOME[role]
}
