"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Award, Trophy, UsersRound } from "lucide-react"
import { AuthGuard } from "@/components/auth/auth-guard"
import { SignOutButton } from "@/components/auth/sign-out-button"

const navigation = [
  { href: "/coordinator/users", label: "Users", icon: UsersRound },
  { href: "/coordinator/results", label: "Results", icon: Trophy },
  { href: "/coordinator/certificates", label: "Certificates", icon: Award },
]

export default function CoordinatorLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  return (
    <AuthGuard role="coordinator">
      <div className="min-h-screen bg-background">
        <header className="border-b border-border bg-card/80">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
            <Link href="/coordinator/users" className="flex items-center gap-2 font-semibold">
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Trophy className="size-4" />
              </span>
              Coordinator
            </Link>
            <SignOutButton role="coordinator" className="w-auto px-3" />
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 pb-28 sm:px-6 sm:py-8">
          {children}
        </main>

        <nav
          aria-label="Coordinator navigation"
          className="fixed bottom-4 left-1/2 z-50 flex max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-full border border-border bg-background/90 p-1.5 shadow-xl backdrop-blur-xl"
        >
          {navigation.map(({ href, label, icon: Icon }) => {
            const active = pathname === href
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-w-28 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="size-4" />
                {label}
              </Link>
            )
          })}
        </nav>
      </div>
    </AuthGuard>
  )
}
