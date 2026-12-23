"use client";

export default function PrintCertificateButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="certificate-no-print inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--accent)] px-5 text-sm font-bold text-[var(--button-foreground)] transition-opacity hover:opacity-85"
    >
      Download / print as PDF
    </button>
  );
}
