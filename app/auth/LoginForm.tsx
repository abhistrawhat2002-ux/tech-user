"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LuArrowRight, LuLock } from "react-icons/lu";
import { EmailField, PasswordField } from "./AuthFields";
import AuthShell from "./AuthShell";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { safeNextPath } from "@/lib/auth-redirect";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const callbackError = searchParams.get("auth_error") === "callback";
  const adminEmailNotice = searchParams.get("notice") === "admin";
  const requestedDestination = searchParams.get("next");
  const registerHref = requestedDestination
    ? `/register?next=${encodeURIComponent(safeNextPath(requestedDestination))}`
    : "/register";

  async function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    setError("");
    if (!isSupabaseConfigured) {
      setError("Supabase is not configured. Add the shared project URL and publishable key to .env.local.");
      return;
    }

    const formData = new FormData(formEvent.currentTarget);
    setSubmitting(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: String(formData.get("email") ?? "").trim(),
        password: String(formData.get("password") ?? ""),
      });
      if (signInError) throw signInError;

      const destination = safeNextPath(
        searchParams.get("next"),
      );
      router.replace(destination);
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not log in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      eyebrow="HELLO AGAIN"
      heading="Welcome back"
      description="Log in to register for events and submit your UPI payment reference."
      alignTop
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <EmailField />
        <PasswordField
          label="Password"
          id="password"
          autoComplete="current-password"
        />
        <Link
          href="/forgot-password"
          className="self-end text-sm font-semibold text-[var(--accent)] underline underline-offset-4"
        >
          Forgot password?
        </Link>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-13 items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 text-base font-bold text-[var(--button-foreground)] transition-transform duration-200 hover:-translate-y-0.5"
        >
          {submitting ? "Logging in..." : "Log in"}
          <LuArrowRight aria-hidden="true" className="size-4" />
        </button>

        {(error || callbackError || adminEmailNotice) && (
          <p
            role="alert"
            className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm leading-relaxed text-[var(--foreground)]"
          >
            {error ||
              (callbackError
                ? "We couldn't verify that link. Request a new link or log in again."
                : "This email is reserved for the admin account. Log in instead.")}
          </p>
        )}

        <p className="text-center text-sm text-[var(--muted)]">
          New here?{" "}
          <Link
            href={registerHref}
            className="font-semibold text-[var(--accent)] underline decoration-2 underline-offset-4"
          >
            Create an account
          </Link>
        </p>

        <p className="flex items-center justify-center gap-2 text-center text-xs text-[var(--muted)]">
          <LuLock aria-hidden="true" className="size-3.5" />
          Accounts are managed by the shared Supabase project.
        </p>
      </form>
    </AuthShell>
  );
}
