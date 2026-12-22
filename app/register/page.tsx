import type { Metadata } from "next";
import { Suspense } from "react";
import RegisterForm from "../auth/RegisterForm";

export const metadata: Metadata = {
  title: "Create an account | Tech Samprathi 2K27",
  description:
    "Create your Tech Samprathi 2K27 account to register for events.",
};

export default function RegisterPage() {
  return (
    <Suspense fallback={<main className="event-loading" role="status">Loading registration...</main>}>
      <RegisterForm />
    </Suspense>
  );
}
