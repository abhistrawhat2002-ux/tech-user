import type { Metadata } from "next";
import { Suspense } from "react";
import LoginForm from "../auth/LoginForm";

export const metadata: Metadata = {
  title: "Log in | Tech Samprathi 2K27",
  description: "Log in to your Tech Samprathi 2K27 account.",
};

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="event-loading" role="status">Loading login...</main>}>
      <LoginForm />
    </Suspense>
  );
}
