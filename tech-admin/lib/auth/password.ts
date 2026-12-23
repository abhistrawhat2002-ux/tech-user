import "server-only"


export const MIN_PASSWORD_LENGTH = 6

export function validatePassword(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `The login password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  }
  if (password.length > 200) {
    return "That password is too long."
  }
  return null
}