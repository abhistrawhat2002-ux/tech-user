"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AlertCircle, ArrowRight, Loader2, Lock, Mail, UserRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PasswordVisibilityToggle } from "@/components/auth/password-visibility-toggle"
import { useToast } from "@/components/ui/sonner"
import { useAuthState } from "@/hooks/use-auth"
import { lookupCoordinator } from "@/lib/auth/resolve-role"
import { resolvePostLoginPath } from "@/lib/auth/roles"
import { describeAuthError, describeDbError } from "@/lib/errors"
import { supabase } from "@/lib/supabase"

export default function CoordinatorLoginPage() {
  const router = useRouter()
  const { toast } = useToast()
  const { loading: sessionLoading } = useAuthState()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const nextPath = () => new URLSearchParams(window.location.search).get("next")

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)
    const normalizedEmail = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizedEmail) || !password) {
      setErrorMessage("Enter a valid email address and password.")
      return
    }

    setLoading(true)
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      })
      if (error) {
        const info = describeAuthError(error)
        setErrorMessage(info.message)
        toast(info.message, { variant: "destructive" })
        return
      }

      const userId = data.user?.id
      if (!userId) {
        setErrorMessage("The sign-in completed without an account. Please try again.")
        return
      }

      const coordinator = await lookupCoordinator(supabase, userId)
      if (!coordinator.ok) {
        const info = describeDbError(coordinator.error, "We couldn't verify your coordinator access.")
        setErrorMessage(info.message)
        const { error: signOutError } = await supabase.auth.signOut({ scope: "local" })
        if (signOutError) {
          console.error("[auth] coordinator session cleanup failed:", signOutError.message)
          setErrorMessage(`${info.message} Sign out and try again before continuing.`)
        }
        return
      }
      if (!coordinator.isCoordinator) {
        const { error: signOutError } = await supabase.auth.signOut({ scope: "local" })
        if (signOutError) {
          console.error("[auth] coordinator role mismatch sign-out failed:", signOutError.message)
          setErrorMessage("This account is not a coordinator, and we couldn't safely end its session. Please retry.")
          return
        }
        setErrorMessage("This account doesn't have coordinator access. Choose the correct portal or contact an administrator.")
        return
      }

      toast("Signed in to your coordinator portal.", { variant: "success" })
      router.replace(resolvePostLoginPath("coordinator", nextPath()))
      router.refresh()
    } catch (error) {
      const info = describeAuthError(error)
      setErrorMessage(info.message)
      toast(info.message, { variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  const disabled = loading || sessionLoading

  return (
    <main className="flex min-h-screen items-center justify-center bg-linear-to-br from-background via-background to-muted/50 px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary/10">
            <UserRound className="size-7 text-primary" />
          </div>
          <CardTitle className="text-2xl font-bold">Coordinator sign in</CardTitle>
          <CardDescription>
            Sign in to view participants and submit results for events assigned to you.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={signIn} noValidate>
              <div className="space-y-2">
                <Label htmlFor="coordinator-email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="coordinator-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="pl-10"
                    required
                    disabled={disabled}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="coordinator-password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="coordinator-password"
                    type={passwordVisible ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="pl-10 pr-10"
                    required
                    disabled={disabled}
                  />
                  <PasswordVisibilityToggle
                    visible={passwordVisible}
                    label="password"
                    onToggle={() => setPasswordVisible((visible) => !visible)}
                    disabled={disabled}
                  />
                </div>
              </div>
              {errorMessage && (
                <p role="alert" className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  {errorMessage}
                </p>
              )}
              <Button type="submit" className="w-full gap-2" disabled={disabled}>
                {loading && <Loader2 className="size-4 animate-spin" />}
                {loading ? "Signing in..." : "Sign in"}
                {!loading && <ArrowRight className="size-4" />}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                <Link className="underline underline-offset-4" href="/auth/login">Change portal</Link>
              </p>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
