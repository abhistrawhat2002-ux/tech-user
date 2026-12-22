import type { Metadata } from "next";
import ForgotPasswordForm from "../auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot password | Tech Samprathi 2K27",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
