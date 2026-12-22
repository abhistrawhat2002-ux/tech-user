const INTERNAL_ORIGIN = "https://participant.invalid"

export function safeNextPath(value: string | null, fallback = "/home") {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return fallback
  }

  const target = new URL(value, INTERNAL_ORIGIN)
  if (target.origin !== INTERNAL_ORIGIN) {
    return fallback
  }

  return `${target.pathname}${target.search}${target.hash}`
}
