"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PasswordField } from "./AuthFields";
import AuthShell from "./AuthShell";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";

export default function ResetPasswordForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    if (password !== form.get("confirmPassword")) {
      setError("The two passwords do not match.");
      return;
    }
    if (!isSupabaseConfigured) {
      setError("Supabase is not configured. Add the shared project URL and publishable key to .env.local.");
      return;
    }

    setSubmitting(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      router.replace("/home");
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not update your password.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      eyebrow="ACCOUNT RECOVERY"
      heading="Choose a new password"
      description="Use at least 8 characters for your new password."
      alignTop
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <PasswordField label="New password" id="password" autoComplete="new-password" />
        <PasswordField
          label="Confirm new password"
          id="confirmPassword"
          autoComplete="new-password"
        />
        {error && (
          <p role="alert" className="border-l-4 border-red-500 pl-3 text-sm text-red-400">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="min-h-13 rounded-full bg-[var(--accent)] px-6 font-bold text-[var(--button-foreground)] disabled:opacity-60"
        >
          {submitting ? "Updating password..." : "Update password"}
        </button>
      </form>
    </AuthShell>
  );
}
