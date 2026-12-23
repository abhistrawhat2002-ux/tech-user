"use client"

import { useState } from "react"
import { Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

type DemoCertificate = "participation" | "1" | "2" | "3"
type DemoTemplate = {
  title: string
  ribbon: string
  badge: string
  accent: string
  ink: string
  borderStyle: "double" | "solid" | "groove"
  borderWidth: number
}

const demoOptions: { value: DemoCertificate; label: string }[] = [
  { value: "participation", label: "Participation" },
  { value: "1", label: "1st place" },
  { value: "2", label: "2nd place" },
  { value: "3", label: "3rd place" },
]

const demoTemplates: Record<DemoCertificate, DemoTemplate> = {
  participation: {
    title: "Certificate of Participation",
    ribbon: "CELEBRATING PARTICIPATION",
    badge: "✓",
    accent: "#b9ff66",
    ink: "#42632f",
    borderStyle: "double",
    borderWidth: 6,
  },
  "1": {
    title: "First Place Winner",
    ribbon: "FIRST PLACE · GOLD AWARD",
    badge: "1",
    accent: "#c99a24",
    ink: "#76570c",
    borderStyle: "double",
    borderWidth: 10,
  },
  "2": {
    title: "Second Place Winner",
    ribbon: "SECOND PLACE · SILVER AWARD",
    badge: "2",
    accent: "#94a1b2",
    ink: "#465568",
    borderStyle: "solid",
    borderWidth: 6,
  },
  "3": {
    title: "Third Place Winner",
    ribbon: "THIRD PLACE · BRONZE AWARD",
    badge: "3",
    accent: "#bd7044",
    ink: "#704021",
    borderStyle: "groove",
    borderWidth: 8,
  },
}

function ordinal(position: number) {
  const mod100 = position % 100
  const suffix =
    mod100 >= 11 && mod100 <= 13
      ? "th"
      : position % 10 === 1
        ? "st"
        : position % 10 === 2
          ? "nd"
          : position % 10 === 3
            ? "rd"
            : "th"
  return `${position}${suffix}`
}

export function CertificateDemoDialog() {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<DemoCertificate | null>(null)
  const winnerPosition = selected && selected !== "participation" ? Number(selected) : null
  const template = selected ? demoTemplates[selected] : null

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (!nextOpen) setSelected(null)
      }}
    >
      <Button variant="outline" className="gap-2" onClick={() => setOpen(true)}>
        <Eye className="size-4" />
        Demo certificates
      </Button>
      <DialogContent className="w-[calc(100vw-1rem)] max-h-[92dvh] max-w-none overflow-x-hidden overflow-y-auto sm:w-[min(92vw,64rem)] sm:max-h-[92vh] sm:max-w-5xl">
        <DialogHeader className="pr-8">
          <DialogTitle>Certificate template preview</DialogTitle>
          <DialogDescription>
            Choose a sample certificate to preview the template participants will receive.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {demoOptions.map((option) => (
            <Button
              key={option.value}
              type="button"
              variant={selected === option.value ? "default" : "outline"}
              aria-pressed={selected === option.value}
              onClick={() => setSelected(option.value)}
              className="min-h-11"
            >
              {option.label}
            </Button>
          ))}
        </div>

        {selected && template ? (
          <div className="w-full min-w-0 overflow-x-hidden rounded-xl bg-muted/40 p-2 sm:p-5">
            <div
              className="relative mx-auto flex min-h-[360px] w-full min-w-0 max-w-4xl flex-col items-center justify-center overflow-hidden bg-white px-3 py-6 text-center text-[#172117] sm:min-h-[450px] sm:px-14 sm:py-8"
              style={{ borderColor: template.accent, borderStyle: template.borderStyle, borderWidth: template.borderWidth }}
            >
              <div className="absolute inset-2 border border-[#172117]/15" style={{ borderColor: `${template.accent}66` }} aria-hidden="true" />
              <p className="relative max-w-full break-words text-[9px] font-extrabold uppercase leading-relaxed tracking-[0.12em] sm:text-xs sm:tracking-[0.3em]" style={{ color: template.ink }}>
                NNRG · Tech Samprathi 2K27
              </p>
              <p className="relative mt-4 text-[9px] font-bold uppercase tracking-[0.16em] sm:text-xs" style={{ color: template.ink }}>
                {template.ribbon}
              </p>
              <div className="relative mt-3 grid size-12 place-items-center rounded-full border-2 text-xl font-black sm:mt-5 sm:size-16 sm:text-2xl" style={{ borderColor: template.accent, color: template.ink }} aria-hidden="true">
                {template.badge}
              </div>
              <h2 className="relative mt-4 max-w-full break-words text-base font-black uppercase tracking-[0.04em] sm:mt-6 sm:text-4xl sm:tracking-[0.1em]" style={{ color: template.ink }}>
                {template.title}
              </h2>
              <p className="relative mt-5 text-sm text-[#5b665b] sm:mt-7 sm:text-base">
                This certificate is proudly presented to
              </p>
              <p className="relative mt-2 max-w-full break-words text-2xl font-bold text-[#20301f] sm:text-4xl">
                Demo Participant
              </p>
              <p className="relative mt-4 max-w-2xl text-sm leading-relaxed text-[#5b665b] sm:mt-5 sm:text-base">
                {winnerPosition
                  ? `for earning ${ordinal(winnerPosition)} place based on the event results`
                  : "in recognition of participation in"}
              </p>
              <h3 className="relative mt-1 max-w-full break-words text-xl font-bold sm:text-2xl" style={{ color: template.ink }}>
                Sample Event
              </h3>
              <div className="relative mt-8 flex w-full max-w-xl items-end justify-between gap-6 text-left sm:mt-10">
                <div className="border-t border-[#172117]/30 pt-2">
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-[#5b665b] sm:text-xs">Event organizers</p>
                  <p className="mt-1 text-xs font-bold sm:text-sm">NNRG</p>
                </div>
                <div className="text-right">
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-[#5b665b] sm:text-xs">Certificate ID</p>
                  <p className="mt-1 font-mono text-xs font-bold sm:text-sm">DEMO-2027-001</p>
                </div>
              </div>
            </div>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              Preview only — demo names and event details are not issued certificates.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            Select a certificate type to preview its template.
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
