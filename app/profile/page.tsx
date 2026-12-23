import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import ParticipantNav from "../participant/ParticipantNav";
import { requireParticipant } from "../participant/requireParticipant";
import ProfileForm, { type ParticipantProfile } from "./ProfileForm";

export const metadata: Metadata = {
  title: "Profile | Tech Samprathi 2K27",
};

export default function ProfilePage() {
  return (
    <Suspense fallback={<main className="event-loading" role="status">Loading your profile...</main>}>
      <ProfileContent />
    </Suspense>
  );
}

async function ProfileContent() {
  await connection();
  const { supabase, user } = await requireParticipant("/profile");
  const { data, error } = await supabase
    .from("event_participant_profiles")
    .select("full_name,year_of_study,phone")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load your profile: ${error.message}`);
  }

  const metadataName = user.user_metadata.full_name;
  const profile: ParticipantProfile = {
    full_name:
      data?.full_name ??
      (typeof metadataName === "string" ? metadataName : ""),
    year_of_study: data?.year_of_study ?? "",
    phone: data?.phone ?? "",
  };

  return (
    <main className="event-shell min-h-screen pb-14 pt-24 sm:pb-20 sm:pt-28">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
        Participant dashboard
      </p>
      <h1 className="mt-4 text-4xl font-black tracking-[-0.05em] sm:text-6xl">
        Your profile
      </h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--muted)]">
        Keep your participant details up to date for event registrations.
      </p>
      <ParticipantNav active="profile" />
      <ProfileForm
        userId={user.id}
        email={user.email ?? ""}
        initialProfile={profile}
      />
    </main>
  );
}
