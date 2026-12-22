import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import ResetPasswordForm from "../auth/ResetPasswordForm";
import { requireParticipant } from "../participant/requireParticipant";

export const metadata: Metadata = {
  title: "Choose a new password | Tech Samprathi 2K27",
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<main className="event-loading" role="status">Verifying your reset link...</main>}>
      <ResetPasswordContent />
    </Suspense>
  );
}

async function ResetPasswordContent() {
  await connection();
  await requireParticipant("/reset-password");
  return <ResetPasswordForm />;
}
