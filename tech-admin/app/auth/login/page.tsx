"use client"

import { ArrowRight, ShieldCheck, UserRound } from "lucide-react"
import { useRouter } from "next/navigation"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

export default function PortalChoicePage() {
  const router = useRouter()

  return (
    <main className="flex min-h-screen items-center justify-center bg-linear-to-br from-background via-background to-muted/50 px-4 py-12">
      <Dialog open onOpenChange={() => undefined}>
        <DialogContent className="sm:max-w-xl" showCloseButton={false}>
          <DialogHeader className="pr-6">
            <DialogTitle className="text-xl">Choose your sign-in</DialogTitle>
            <DialogDescription>
              Select the portal assigned to your account to continue.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              type="button"
              variant="outline"
              className="relative h-auto min-h-32 flex-col items-start gap-3 whitespace-normal p-5 text-left"
              onClick={() => router.push("/auth/coordinator/login")}
            >
              <UserRound className="size-5 text-primary" />
              <span className="space-y-1">
                <span className="block font-semibold">Coordinator login</span>
                <span className="block text-xs font-normal text-muted-foreground">
                  View your assigned events and submit results.
                </span>
              </span>
              <ArrowRight className="absolute right-4 bottom-4 size-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              className="relative h-auto min-h-32 flex-col items-start gap-3 whitespace-normal p-5 text-left"
              onClick={() => router.push("/auth/admin/login")}
            >
              <ShieldCheck className="size-5 text-primary" />
              <span className="space-y-1">
                <span className="block font-semibold">Admin login</span>
                <span className="block text-xs font-normal text-muted-foreground">
                  Manage events, departments, payments, and analytics.
                </span>
              </span>
              <ArrowRight className="absolute right-4 bottom-4 size-4" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  )
}
