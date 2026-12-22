"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { EmailField } from "./AuthFields";
import AuthShell from "./AuthShell";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";

export default function ForgotPasswordForm() {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("");
    setError("");

    if (!isSupabaseConfigured) {
      setError("Supabase is not configured. Add the shared project URL and publishable key to .env.local.");
      return;
    }

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    setSubmitting(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=%2Freset-password`,
      });
      if (resetError) throw resetError;
      setStatus("If an account exists for that email, a password reset link has been sent.");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not request a password reset.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      eyebrow="ACCOUNT RECOVERY"
      heading="Reset your password"
      description="We'll send a secure link to the email address associated with your account."
      alignTop
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <EmailField />
        {error && (
          <p role="alert" className="border-l-4 border-red-500 pl-3 text-sm text-red-400">
            {error}
          </p>
        )}
        {status && (
          <p role="status" className="border-l-4 border-[var(--accent)] pl-3 text-sm">
            {status}
          </p>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="min-h-13 rounded-full bg-[var(--accent)] px-6 font-bold text-[var(--button-foreground)] disabled:opacity-60"
        >
          {submitting ? "Sending link..." : "Send reset link"}
        </button>
        <p className="text-center text-sm text-[var(--muted)]">
          Remembered your password?{" "}
          <Link href="/login" className="font-semibold text-[var(--accent)] underline underline-offset-4">
            Log in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
