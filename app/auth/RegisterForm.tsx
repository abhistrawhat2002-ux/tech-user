"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LuArrowRight } from "react-icons/lu";
import { EmailField, Field, PasswordField } from "./AuthFields";
import AuthShell from "./AuthShell";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { safeNextPath } from "@/lib/auth-redirect";

export default function RegisterForm() {
  const registrationDestination = "/home";
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const nextPath = safeNextPath(searchParams.get("next"));
  const loginHref = searchParams.get("next")
    ? `/login?next=${encodeURIComponent(nextPath)}`
    : "/login";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setStatus("");

    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();

    if (email.toLowerCase() === "admin@gmail.com") {
      router.replace("/login?notice=admin");
      return;
    }

    if (!isSupabaseConfigured) {
      setError("Supabase is not configured. Add the shared project URL and publishable key to .env.local.");
      return;
    }

    setSubmitting(true);
    try {
      const { data: result, error: signUpError } = await supabase.auth.signUp({
        email,
        password: String(data.get("password") ?? ""),
        options: {
          data: {
            full_name: String(data.get("fullName") ?? "").trim(),
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(registrationDestination)}`,
        },
      });
      if (signUpError) throw signUpError;

      if (result.session) {
        router.replace(registrationDestination);
        router.refresh();
      } else {
        setStatus("Account created. Confirm your email and you'll be sent to Home automatically.");
        form.reset();
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not create your account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      eyebrow="JOIN US"
      heading="Create your"
      description="Register once, then pick the events you want to take part in."
      flushTop
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <Field label="Name" id="fullName" name="fullName" type="text" required autoComplete="name" placeholder="Your name" />
        <EmailField />
        <PasswordField label="Password" id="password" autoComplete="new-password" />

        {error && (
          <p role="alert" className="border-l-4 border-red-500 pl-3 text-sm text-red-400">{error}</p>
        )}

        <button type="submit" disabled={submitting} className="inline-flex min-h-13 items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 font-bold text-[var(--button-foreground)] transition-opacity hover:opacity-90">
          {submitting ? "Creating account..." : "Create account"}
          <LuArrowRight aria-hidden="true" className="size-4" />
        </button>

        {status && (
          <p role="status" className="border-l-4 border-[var(--accent)] pl-3 text-sm">{status}</p>
        )}

        <p className="text-center text-sm text-[var(--muted)]">
          Already have an account?{" "}
          <Link href={loginHref} className="font-semibold text-[var(--accent)] underline underline-offset-4">Log in</Link>
        </p>
        <p className="text-center text-xs text-[var(--muted)]">Your sign-in uses the shared Supabase project.</p>
      </form>
    </AuthShell>
  );
}