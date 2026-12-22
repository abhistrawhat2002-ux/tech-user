"use client";

import { useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase/client";

const years = ["1st year", "2nd year", "3rd year", "4th year", "PG / Other"];
const controlClass =
  "mt-2 block min-h-13 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-base font-normal text-[var(--foreground)] focus-visible:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]";

export type ParticipantProfile = {
  full_name: string;
  year_of_study: string;
  phone: string;
};

export default function ProfileForm({
  userId,
  email,
  initialProfile,
}: {
  userId: string;
  email: string;
  initialProfile: ParticipantProfile;
}) {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("");
    setError("");
    if (
      newPassword !== confirmPassword &&
      (newPassword.length > 0 || confirmPassword.length > 0)
    ) {
      setError("The new passwords do not match.");
      return;
    }
    if (newPassword && newPassword.length < 8) {
      setError("The new password must be at least 8 characters.");
      return;
    }

    const values = new FormData(event.currentTarget);
    const profile = {
      user_id: userId,
      full_name: String(values.get("fullName") ?? "").trim(),
      year_of_study: String(values.get("yearOfStudy") ?? ""),
      phone: String(values.get("phone") ?? "").trim(),
    };

    setSaving(true);
    try {
      const { error: profileError } = await supabase
        .from("event_participant_profiles")
        .upsert(profile, { onConflict: "user_id" });
      if (profileError) throw profileError;

      const { error: metadataError } = await supabase.auth.updateUser({
        data: { full_name: profile.full_name },
      });
      if (metadataError) {
        throw new Error(
          `Profile details were saved, but the account name could not be updated: ${metadataError.message}`,
        );
      }

      if (newPassword) {
        const { error: passwordError } = await supabase.auth.updateUser({
          password: newPassword,
        });
        if (passwordError) {
          throw new Error(
            `Profile details were saved, but the password could not be updated: ${passwordError.message}`,
          );
        }
      }

      setStatus("Your profile was updated.");
      setNewPassword("");
      setConfirmPassword("");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Your profile could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={saveProfile}
      className="mt-12 grid max-w-3xl gap-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:grid-cols-2 sm:p-8"
    >
      <label className="text-sm font-semibold">
        Full name
        <input
          name="fullName"
          required
          maxLength={160}
          autoComplete="name"
          defaultValue={initialProfile.full_name}
          className={controlClass}
        />
      </label>
      <label className="text-sm font-semibold">
        Email
        <input
          type="email"
          value={email}
          readOnly
          className={`${controlClass} opacity-70`}
        />
        <span className="mt-2 block text-xs font-normal text-[var(--muted)]">
          Email is managed by Supabase Auth and cannot be changed here.
        </span>
      </label>
      <label className="text-sm font-semibold">
        Year of study
        <select
          name="yearOfStudy"
          required
          defaultValue={initialProfile.year_of_study}
          className={controlClass}
        >
          <option value="" disabled>Select your year</option>
          {years.map((year) => (
            <option key={year} value={year} className="bg-white text-black">
              {year}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-semibold sm:col-span-2">
        Phone
        <input
          name="phone"
          type="tel"
          required
          autoComplete="tel"
          inputMode="tel"
          pattern="[+0-9 ()-]{8,20}"
          title="Enter a phone number with 8 to 20 digits or phone symbols."
          defaultValue={initialProfile.phone}
          className={controlClass}
        />
      </label>
      <label className="text-sm font-semibold">
        New password <span className="font-normal text-[var(--muted)]">Optional</span>
        <input
          name="newPassword"
          type="password"
          minLength={8}
          autoComplete="new-password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          className={controlClass}
        />
      </label>
      <label className="text-sm font-semibold">
        Confirm new password
        <input
          name="confirmPassword"
          type="password"
          minLength={8}
          autoComplete="new-password"
          required={Boolean(newPassword)}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          className={controlClass}
        />
      </label>
      {error && (
        <p role="alert" className="sm:col-span-2 border-l-4 border-red-500 pl-3 text-sm text-red-400">
          {error}
        </p>
      )}
      {status && (
        <p role="status" className="sm:col-span-2 border-l-4 border-[var(--accent)] pl-3 text-sm">
          {status}
        </p>
      )}
      <button
        type="submit"
        disabled={saving}
        className="min-h-13 rounded-full bg-[var(--accent)] px-6 font-bold text-[var(--button-foreground)] disabled:opacity-60 sm:col-span-2"
      >
        {saving ? "Saving profile..." : "Save profile"}
      </button>
    </form>
  );
}
