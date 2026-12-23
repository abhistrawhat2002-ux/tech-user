"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { Loader2, ShieldAlert, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuthRole, useAuthState, ROLE_LOGIN, type AuthRole } from "@/hooks/use-auth"
import { isSupabaseConfigured } from "@/lib/supabase"
import { useToast } from "@/components/ui/sonner"

type AuthGuardProps = {
  role: AuthRole
  children: React.ReactNode
}

function FullScreenLoader({ label }: { label: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        {label}
      </div>
    </div>
  )
}

export function AuthGuard({ role, children }: AuthGuardProps) {
  const router = useRouter()
  const { toast } = useToast()
  const { session, loading, signOut } = useAuthState()
  const { role: resolvedRole, loading: roleLoading } = useAuthRole(session?.user?.id, !loading)
  const loginPath = ROLE_LOGIN[role]

  useEffect(() => {
    if (!loading && !session) {
      router.replace(loginPath)
    }
  }, [loading, session, loginPath, router])

  if (!isSupabaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-red-500/10">
              <ShieldAlert className="size-7 text-red-600 dark:text-red-400" />
            </div>
            <CardTitle className="text-xl font-bold">Service unavailable</CardTitle>
            <CardDescription>
              The database connection isn&apos;t configured. Add the Supabase keys to
              <span className="font-medium text-foreground"> .env.local</span> and restart the dev server.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  if (loading || (session && roleLoading)) {
    return <FullScreenLoader label="Checking your session..." />
  }

  if (!session) {
    return <FullScreenLoader label="Redirecting to sign in..." />
  }

  if (resolvedRole !== role) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-amber-500/10">
              <ShieldAlert className="size-7 text-amber-600 dark:text-amber-400" />
            </div>
            <CardTitle className="text-xl font-bold">
              No portal access
            </CardTitle>
            <CardDescription>
              Your account is signed in, but it isn&apos;t linked to an event organizer profile. Contact an existing organizer to get access.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              variant="outline"
              className="h-10 w-full gap-2"
              onClick={async () => {
                const result = await signOut()
                if (!result.ok) {
                  toast(result.error?.message ?? "We couldn't sign you out. Please try again.", {
                    variant: "destructive",
                  })
                  return
                }
                router.replace(loginPath)
                router.refresh()
              }}
            >
              <LogOut className="size-4" />
              Sign out
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <>{children}</>
}
