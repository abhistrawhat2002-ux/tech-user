"use client";

import { useEffect, useRef, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  LuArrowUpRight,
  LuCircleAlert,
  LuCircleCheck,
  LuCreditCard,
  LuShieldCheck,
  LuUsers,
} from "react-icons/lu";
import type { EventRegistration } from "../events/data";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { openCashfreeCheckout } from "@/lib/cashfree-client";

const years = ["1st year", "2nd year", "3rd year", "4th year", "PG / Other"];

const labelClass = "block text-sm font-semibold text-[var(--foreground)]";
const controlClass =
  "mt-2 block min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-base font-normal text-[var(--foreground)] transition-colors placeholder:text-[var(--muted)] hover:border-[var(--accent)]/60 focus-visible:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60";
const boxClass =
  "min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-5 sm:p-6";
const legendClass = "flex items-center gap-2 text-base font-bold sm:text-lg";
const gridClass = "grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2";

function Optional() {
  return <span className="ml-1 text-xs font-normal text-[var(--muted)]">Optional</span>;
}

type FieldProps = ComponentProps<"input"> & { label: string; wide?: boolean };

function Field({ label, wide, required, className, ...props }: FieldProps) {
  return (
    <label className={`${labelClass} ${wide ? "md:col-span-2" : ""}`}>
      {label} {required && <span className="text-[var(--accent)]">*</span>}
      <input {...props} required={required} className={`${controlClass} ${className ?? ""}`} />
    </label>
  );
}

function PhoneField(props: FieldProps) {
  return (
    <Field
      {...props}
      type="tel"
      autoComplete="tel"
      inputMode="tel"
      pattern="[0-9+() -]{8,20}"
      title="Enter a phone number with 8 to 20 digits or phone symbols."
    />
  );
}

function hasMemberDetails(values: FormData, prefix: string) {
  return ["Name", "RollNumber", "Mobile"].some((field) =>
    String(values.get(`${prefix}${field}`) ?? "").trim(),
  );
}

function Member({ title, optional, children }: { title: string; optional: boolean; children: ReactNode }) {
  return (
    <fieldset className={`${boxClass} space-y-4`}>
      <legend className={legendClass}>
        <LuUsers aria-hidden="true" className="text-[var(--accent)]" />
        {title}
        {optional && <Optional />}
      </legend>
      <div className={gridClass}>{children}</div>
    </fieldset>
  );
}

type EventRegistrationFormProps = {
  eventId: string;
  eventTitle: string;
  isOpen: boolean;
  registration: EventRegistration;
  sectionNumber: string;
  loginNext?: string;
};

type ExistingRegistration = {
  id: string;
  referenceCode: string;
  paymentStatus: "pending" | "success" | "failed" | "expired" | "not_required" | null;
};

function formatRegistrationDeadline(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Contact the organizers";
  return `${new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(date)} IST`;
}

export default function EventRegistrationForm({
  eventId,
  eventTitle,
  isOpen,
  registration,
  sectionNumber,
  loginNext,
}: EventRegistrationFormProps) {
  const [status, setStatus] = useState("");
  const [statusIsError, setStatusIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [userEmail, setUserEmail] = useState("");
  const [existingRegistration, setExistingRegistration] = useState<ExistingRegistration | null>(null);
  const [registrationLookupFailed, setRegistrationLookupFailed] = useState(false);
  const [leaderName, setLeaderName] = useState("");
  const [memberTwoStarted, setMemberTwoStarted] = useState(false);
  const [memberThreeStarted, setMemberThreeStarted] = useState(false);
  const [confirmationDialogOpen, setConfirmationDialogOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const confirmationDialogRef = useRef<HTMLDialogElement>(null);
  const paymentAmount = registration.paymentAmount ?? 0;
  const isIndividual = registration.teamFormat === "individual";
  const priceLabel =
    typeof registration.paymentAmount === "number"
      ? paymentAmount === 0
        ? "Free"
        : `₹${paymentAmount.toLocaleString("en-IN")}`
      : registration.fee;
  const priceContext =
    typeof registration.paymentAmount !== "number"
      ? "Confirm the fee with the organizers before submitting."
      : paymentAmount === 0
        ? "No payment is required for this event."
        : `One-time fee per ${isIndividual ? "participant" : "team"}.`;
  const showForm =
    isOpen &&
    !authLoading &&
    Boolean(userEmail) &&
    !existingRegistration &&
    !registrationLookupFailed;
  const registrationComplete =
    existingRegistration?.paymentStatus === "success" ||
    existingRegistration?.paymentStatus === "not_required";
  const existingRegistrationMessage = registrationComplete
    ? "Your payment is confirmed and your registration is complete. You cannot register for this event again."
    : existingRegistration?.paymentStatus === "pending"
      ? "Your registration is saved, but payment is not complete. Continue or retry payment from your Payments page instead of submitting another registration."
      : existingRegistration?.paymentStatus === "failed" ||
          existingRegistration?.paymentStatus === "expired"
        ? `Your registration payment is ${existingRegistration.paymentStatus}. Retry it from your Payments page; do not submit another registration.`
        : "An active registration already exists for this event. Check your Payments page or contact the organizers.";
  const hasMemberTwo = !isIndividual;
  const hasMemberThree =
    registration.teamFormat === "two-or-three" ||
    registration.teamFormat === "demo-team";

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let active = true;
    async function checkAccountAndRegistration() {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (!active) return;
        if (error) {
          setStatus(`Could not verify your account: ${error.message}`);
          setStatusIsError(true);
          return;
        }
        if (!data.user?.email) return;

        setUserEmail(data.user.email);
        const fullName = data.user.user_metadata.full_name;
        if (typeof fullName === "string") setLeaderName(fullName);

        const response = await fetch(`/api/events/${eventId}/registrations`, {
          cache: "no-store",
        });
        const result = (await response.json()) as {
          registration?: ExistingRegistration | null;
          error?: string;
        };
        if (!response.ok) {
          throw new Error(result.error ?? "Your registration status could not be checked.");
        }
        if (!active) return;
        setExistingRegistration(result.registration ?? null);
      } catch (error: unknown) {
        if (!active) return;
        setRegistrationLookupFailed(true);
        setStatus(
          error instanceof Error
            ? error.message
            : "Your registration status could not be checked.",
        );
        setStatusIsError(true);
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    void checkAccountAndRegistration();
    return () => {
      active = false;
    };
  }, [eventId]);

  useEffect(() => {
    const dialog = confirmationDialogRef.current;
    if (!dialog) return;
    if (confirmationDialogOpen && !dialog.open) dialog.showModal();
    if (!confirmationDialogOpen && dialog.open) dialog.close();
  }, [confirmationDialogOpen]);

  function updateOptionalMemberRequirements() {
    const form = formRef.current;
    if (!form) return;

    const values = new FormData(form);
    setMemberTwoStarted(hasMemberDetails(values, "memberTwo"));
    setMemberThreeStarted(hasMemberDetails(values, "memberThree"));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = formRef.current;
    if (!form || !form.reportValidity()) return;
    if (!userEmail) {
      setStatus("Log in with your event account before registering.");
      setStatusIsError(true);
      return;
    }
    setStatus("");
    setStatusIsError(false);
    setConfirmationDialogOpen(true);
  }

  function cancelConfirmation() {
    setConfirmationDialogOpen(false);
  }

  function confirmRegistration() {
    void submitRegistration();
  }

  async function startCashfreeCheckout(registrationId: string, referenceText: string) {
    setStatus(`Registration received for ${eventTitle}.${referenceText} Opening secure payment...`);
    setStatusIsError(false);
    try {
      const response = await fetch("/api/payments/cashfree/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registrationId }),
      });
      const result = (await response.json()) as {
        paymentSessionId?: string;
        mode?: "sandbox" | "production";
        paid?: boolean;
        paymentStatus?: ExistingRegistration["paymentStatus"];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(result.error ?? "The payment could not be started.");
      }
      if (result.paid) {
        setExistingRegistration((current) =>
          current
            ? {
                ...current,
                paymentStatus: result.paymentStatus ?? "success",
              }
            : current,
        );
        setStatus(`Registration received for ${eventTitle}.${referenceText} Your payment is already complete.`);
        setStatusIsError(false);
        return;
      }
      if (!result.paymentSessionId) {
        throw new Error("Cashfree did not return a payment session.");
      }
      await openCashfreeCheckout({
        paymentSessionId: result.paymentSessionId,
        mode: result.mode === "production" ? "production" : "sandbox",
      });
    } catch (error) {
      setStatus(
        `Registration received for ${eventTitle}.${referenceText} ${
          error instanceof Error ? error.message : "The payment could not be started."
        } Do not register again; complete the payment from your Payments page.`,
      );
      setStatusIsError(true);
    }
  }

  async function submitRegistration() {
    if (submitting) return;
    const form = formRef.current;
    if (!form || !form.reportValidity()) return;

    const values = new FormData(form);
    const member = (prefix: string) => ({
      name: String(values.get(`${prefix}Name`) ?? "").trim(),
      rollNumber: String(values.get(`${prefix}RollNumber`) ?? "").trim(),
      phone: String(values.get(`${prefix}Mobile`) ?? "").trim(),
    });
    const teamMembers = [member("memberTwo"), member("memberThree")].filter(
      (item) => item.name || item.rollNumber || item.phone,
    );
    const payload = {
      teamName: String(values.get("teamName") ?? "").trim(),
      leaderName: String(values.get("leaderName") ?? "").trim(),
      leaderRollNumber: String(values.get("leaderRollNumber") ?? "").trim(),
      leaderDepartment: String(values.get("leaderDepartment") ?? "").trim(),
      leaderSection: String(values.get("leaderSection") ?? "").trim(),
      leaderYear: String(values.get("leaderYear") ?? ""),
      leaderMobile: String(values.get("leaderMobile") ?? "").trim(),
      leaderEmail: userEmail,
      organizerNotes: String(values.get("organizerNotes") ?? "").trim(),
      members: teamMembers,
    };

    setSubmitting(true);
    setStatus("");
    setStatusIsError(false);
    try {
      const response = await fetch(`/api/events/${eventId}/registrations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as {
        id?: string;
        referenceCode?: string;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(result.error ?? "The registration could not be submitted.");
      }
      const hasReferenceCode = /^\d{5}$/.test(result.referenceCode ?? "");
      const referenceText = hasReferenceCode
        ? ` Reference: ${result.referenceCode}.`
        : "";
      form.reset();
      setLeaderName("");
      setMemberTwoStarted(false);
      setMemberThreeStarted(false);
      setConfirmationDialogOpen(false);
      if (!result.id) {
        setRegistrationLookupFailed(true);
        setStatus(
          `Registration received for ${eventTitle}, but its payment details could not be loaded. Do not register again; contact the organizers.`,
        );
        setStatusIsError(true);
        return;
      }
      setExistingRegistration({
        id: result.id,
        referenceCode: result.referenceCode ?? "",
        paymentStatus: paymentAmount > 0 ? "pending" : "not_required",
      });
      if (paymentAmount > 0) {
        await startCashfreeCheckout(result.id, referenceText);
      } else if (hasReferenceCode) {
        setStatus(`Registration received for ${eventTitle}. Reference: ${result.referenceCode}.`);
        setStatusIsError(false);
      } else {
        setStatus(
          `Registration received for ${eventTitle}, but its five-digit reference is unavailable. Do not register again; contact the organizers.`,
        );
        setStatusIsError(true);
      }
    } catch (error) {
      setConfirmationDialogOpen(false);
      setStatus(error instanceof Error ? error.message : "The registration could not be submitted.");
      setStatusIsError(true);
    } finally {
      setSubmitting(false);
    }
  }

  const statusMessage =
    status ||
    (!isSupabaseConfigured
      ? "Supabase is not configured. Registration is unavailable."
      : "");

  return (
    <motion.section
      id="registration"
      className="scroll-mt-24 border-b border-[var(--border)] bg-[var(--surface)]"
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      <div className="event-shell py-12 sm:py-20 lg:py-28">
      <div className="grid items-start gap-8 sm:gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)] lg:gap-16">
      <div className="lg:sticky lg:top-28">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
          {sectionNumber} · Registration · {eventTitle}
        </p>
        <h2 className="my-4 text-[clamp(1.4rem,2.8vw,2.25rem)] font-semibold leading-[1.05] tracking-[-0.04em]">
          {isIndividual ? "Join the challenge" : "Bring your team"}.
        </h2>
        <p className="text-base leading-relaxed text-[var(--muted)] sm:text-lg">
          {registration.teamSize}
        </p>
        {(registration.registrationDeadline || registration.registrationsRemaining !== undefined) && (
          <dl className="mt-6 grid gap-4 border-t border-[var(--border)] pt-5 text-sm">
            {registration.registrationDeadline && (
              <div>
                <dt className="font-semibold text-[var(--foreground)]">Registration closes</dt>
                <dd className="mt-1 text-[var(--muted)]">{formatRegistrationDeadline(registration.registrationDeadline)}</dd>
              </div>
            )}
            {registration.registrationsRemaining !== undefined && (
              <div>
                <dt className="font-semibold text-[var(--foreground)]">Registrations remaining</dt>
                <dd className="mt-1 text-[var(--muted)]">{registration.registrationsRemaining}</dd>
              </div>
            )}
          </dl>
        )}
      </div>

      <div className="min-w-0 space-y-4">
        {!showForm ? (
          <div className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-xl shadow-black/10">
            <div className="border-b border-[var(--border)] bg-[var(--surface-soft)] px-5 py-5 sm:px-7">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
                Event fee
              </p>
              <p className="mt-2 break-words text-4xl font-extrabold leading-tight tracking-tight text-[var(--foreground)] sm:text-5xl">
                {priceLabel}
              </p>
              <p className="mt-2 text-sm text-[var(--muted)]">{priceContext}</p>
            </div>
            <div className="space-y-5 p-5 sm:p-7">
              <div>
                <h3 className="text-lg font-bold">Before you register</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                  {registration.teamSize}. Review the event details and make sure you meet the participation
                  requirements.
                </p>
              </div>
              {registration.registrationDeadline && (
                <div className="rounded-xl bg-[var(--surface-soft)] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                    Registration closes
                  </p>
                  <p className="mt-1 text-sm font-medium">
                    {formatRegistrationDeadline(registration.registrationDeadline)}
                  </p>
                </div>
              )}
              {existingRegistration ? (
                <div
                  className={`flex items-start gap-3 rounded-xl border p-4 text-sm leading-relaxed ${
                    registrationComplete
                      ? "border-[var(--accent)]/30 bg-[var(--accent)]/10"
                      : "border-amber-500/30 bg-amber-500/10"
                  }`}
                  role="status"
                >
                  {registrationComplete ? (
                    <LuCircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[var(--accent)]" />
                  ) : (
                    <LuCircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-amber-500" />
                  )}
                  <div className="space-y-2">
                    <p
                      className={
                        registrationComplete
                          ? "text-xl font-bold text-[var(--accent)] sm:text-2xl"
                          : "font-bold"
                      }
                    >
                      {registrationComplete ? "Registered" : "Registration already started"}
                    </p>
                    <p>{existingRegistrationMessage}</p>
                    {existingRegistration.referenceCode && (
                      <p className="font-semibold">Reference: {existingRegistration.referenceCode}</p>
                    )}
                    <Link
                      href="/payments"
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent)] px-4 font-bold text-[var(--button-foreground)] transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      Go to payments
                      <LuArrowUpRight aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ) : registrationLookupFailed ? (
                <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm">
                  <p>{statusMessage || "Your registration status could not be checked."}</p>
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="mt-3 min-h-10 rounded-lg bg-[var(--surface)] px-4 font-semibold"
                  >
                    Check again
                  </button>
                </div>
              ) : authLoading ? (
                <p role="status" className="flex items-center gap-2 rounded-xl bg-[var(--surface-soft)] p-4 text-sm text-[var(--muted)]">
                  <span className="size-4 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" aria-hidden="true" />
                  Checking your event account...
                </p>
              ) : !isOpen ? (
                <div role="status" className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
                  <LuCircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-amber-500" />
                  <p>Registration is closed for this event. Check back later or contact the organizers.</p>
                </div>
              ) : isSupabaseConfigured ? (
                <div className="space-y-3">
                  <p className="text-sm leading-relaxed text-[var(--muted)]">
                    Sign in with your event account to fill in and submit the registration form.
                  </p>
                  <Link
                    href={`/login?next=${encodeURIComponent(loginNext ?? `/events/${eventId}#registration`)}`}
                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-bold text-[var(--button-foreground)] transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] sm:w-auto"
                  >
                    Sign in to register
                    <LuArrowUpRight aria-hidden="true" />
                  </Link>
                </div>
              ) : null}
              {statusMessage && !registrationLookupFailed && (
                <div
                  className={`flex items-start gap-3 rounded-xl border p-4 text-sm leading-relaxed ${
                    statusIsError || !isSupabaseConfigured
                      ? "border-red-500/30 bg-red-500/10"
                      : "border-[var(--accent)]/30 bg-[var(--accent)]/10"
                  }`}
                  role={statusIsError || !isSupabaseConfigured ? "alert" : "status"}
                  aria-live="polite"
                >
                  {statusIsError || !isSupabaseConfigured ? (
                    <LuCircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-red-500" />
                  ) : (
                    <LuCircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[var(--accent)]" />
                  )}
                  <p>{statusMessage}</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
        <div className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-xl shadow-black/10">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] bg-[var(--surface-soft)] px-5 py-5 sm:px-7">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
                Event registration
              </p>
              <h3 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">
                {isIndividual ? "Participant details" : "Team details"}
              </h3>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Complete the required fields to reserve your place.
              </p>
            </div>
            <span className="rounded-full border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs font-semibold text-[var(--muted)]">
              {isIndividual ? "Individual entry" : registration.teamSize}
            </span>
          </div>
        <form
          ref={formRef}
          className="grid gap-6 p-5 sm:gap-8 sm:p-7"
          onSubmit={handleSubmit}
          onChange={updateOptionalMemberRequirements}
          onInput={updateOptionalMemberRequirements}
          aria-busy={submitting}
        >
          <fieldset disabled={submitting} className="contents">
        <div className={gridClass}>
          {!isIndividual && (
            <Field required label="Team name" name="teamName" autoComplete="organization-title" placeholder="Enter your team name" />
          )}
          <Field
            required
            label={isIndividual ? "Participant full name" : "Team leader full name"}
            name="leaderName"
            autoComplete="name"
            value={leaderName}
            onChange={(event) => setLeaderName(event.target.value)}
          />
          <Field
            required
            label={isIndividual ? "Participant roll number" : "Leader roll number"}
            name="leaderRollNumber"
            placeholder="Enter your college roll number"
          />
          <Field
            required
            label={isIndividual ? "Participant department" : "Leader department"}
            name="leaderDepartment"
            placeholder="For example, CSE"
          />
          <Field
            required
            label={isIndividual ? "Section" : "Leader section"}
            name="leaderSection"
            maxLength={40}
            placeholder="For example, A"
          />
          <label className={labelClass}>
            {isIndividual ? "Year of study" : "Leader year of study"} <span className="text-[var(--accent)]">*</span>
            <select
              name="leaderYear"
              defaultValue=""
              required
              className={controlClass}
            >
              <option value="" disabled className="bg-white text-black">
                Select year
              </option>
              {years.map((year) => (
                <option key={year} value={year} className="bg-white text-black">
                  {year}
                </option>
              ))}
            </select>
          </label>
          <PhoneField
            required
            label={isIndividual ? "Mobile number" : "Leader mobile number"}
            name="leaderMobile"
            placeholder="Enter a contact number"
          />
          <Field
            wide
            required
            label={isIndividual ? "Email address" : "Leader email address"}
            name="leaderEmail"
            type="email"
            autoComplete="email"
            value={userEmail}
            readOnly
            className={`${controlClass} cursor-not-allowed opacity-75`}
          />
        </div>

        {hasMemberTwo && (
          <Member title="Member 2" optional>
            <Field label="Member 2 full name" name="memberTwoName" autoComplete="name" required={memberTwoStarted} />
            <Field label="Member 2 roll number" name="memberTwoRollNumber" required={memberTwoStarted} />
            <PhoneField label="Member 2 mobile number" name="memberTwoMobile" />
          </Member>
        )}

        {hasMemberThree && (
          <Member title="Member 3" optional>
            <Field label="Member 3 full name" name="memberThreeName" autoComplete="name" required={memberThreeStarted} />
            <Field label="Member 3 roll number" name="memberThreeRollNumber" required={memberThreeStarted} />
            <PhoneField label="Member 3 mobile number" name="memberThreeMobile" />
          </Member>
        )}

        <label className={`${labelClass} block`}>
          Notes for the organizers <Optional />
          <textarea
            name="organizerNotes"
            rows={4}
            maxLength={1000}
            placeholder="Share a project title, accessibility request, or question."
            className={`${controlClass} min-h-28 resize-y`}
          />
        </label>

        <fieldset className={`${boxClass} space-y-4`}>
          <legend className={legendClass}>
            <LuCreditCard aria-hidden="true" className="text-[var(--accent)]" />
            Fee &amp; payment
          </legend>
          <div className="grid gap-4 text-sm leading-relaxed">
            <p className="flex flex-wrap items-center gap-2">
              <strong className="rounded-lg bg-[var(--background)] px-3 py-2 text-base text-[var(--foreground)]">
                {registration.fee}
              </strong>
              <span className="text-[var(--muted)]">{registration.teamSize}</span>
            </p>
            <p className="text-[var(--muted)]">
              {paymentAmount > 0
                ? "After you submit your registration, you will continue to Cashfree's secure checkout to pay the fee. Your payment is confirmed automatically once Cashfree reports success."
                : registration.paymentAmount === 0
                  ? "No payment is due for this event. Submit your registration to confirm your place."
                  : "The event fee has not been configured yet. Contact the organizers before submitting."}
            </p>
            <p className="text-[var(--muted)]">
              Only one active registration is allowed for your account for this event. If payment is incomplete, use your Payments page to finish or retry it.
            </p>
          </div>
        </fieldset>

        <div className="flex items-start gap-3 rounded-xl bg-[var(--surface-soft)] p-4 text-sm leading-relaxed text-[var(--muted)]">
          <LuShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[var(--accent)]" />
          <span>Your details are shared only with the organizers of this event.</span>
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-base font-bold text-[var(--button-foreground)] shadow-lg shadow-[var(--accent)]/10 transition-all hover:-translate-y-0.5 hover:brightness-95 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 sm:text-lg"
        >
          {submitting
            ? "Submitting..."
            : paymentAmount > 0
              ? "Continue to payment"
              : isIndividual
                ? "Register participant"
                : "Register team"}
          <LuArrowUpRight aria-hidden="true" />
        </button>
        {statusMessage && (
          <div
            className={`flex items-start gap-3 rounded-xl border p-4 text-sm leading-relaxed ${
              statusIsError || !isSupabaseConfigured
                ? "border-red-500/30 bg-red-500/10"
                : "border-[var(--accent)]/30 bg-[var(--accent)]/10"
            }`}
            role={statusIsError || !isSupabaseConfigured ? "alert" : "status"}
            aria-live="polite"
          >
            {statusIsError || !isSupabaseConfigured ? (
              <LuCircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-red-500" />
            ) : (
              <LuCircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[var(--accent)]" />
            )}
            <p>{statusMessage}</p>
          </div>
        )}
          </fieldset>
        </form>
        </div>
        <dialog
          ref={confirmationDialogRef}
          role="alertdialog"
          aria-labelledby="registration-confirmation-title"
          aria-describedby="registration-confirmation-description"
          onCancel={(event) => {
            event.preventDefault();
            if (!submitting) cancelConfirmation();
          }}
          onClose={() => setConfirmationDialogOpen(false)}
          className="fixed inset-0 m-auto max-h-[90dvh] w-[min(92vw,32rem)] max-w-none overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-0 text-[var(--foreground)] shadow-2xl backdrop:bg-black/70"
        >
          <div className="space-y-6 p-6 sm:p-8">
            <div>
              <span className="flex size-11 items-center justify-center rounded-full bg-[var(--accent)]/15 text-[var(--accent)]">
                <LuShieldCheck aria-hidden="true" className="size-5" />
              </span>
              <p className="mt-4 text-xs font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
                Final check
              </p>
              <h3 id="registration-confirmation-title" className="mt-1 text-2xl font-bold">
                Confirm registration
              </h3>
            </div>
            <div id="registration-confirmation-description" className="space-y-3 text-sm leading-relaxed">
              <p>
                Submit your details for <strong>{eventTitle}</strong>? Please check that the participant
                and team information is correct.
              </p>
              <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-4">
                You can have only one active registration for this event. If payment does not complete,
                retry it from your Payments page instead of submitting another registration.
              </p>
              {paymentAmount > 0 && (
                <>
                  <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-4">
                    Payment due: <strong className="text-base">₹{paymentAmount.toLocaleString("en-IN")}</strong>
                  </p>
                  <p className="text-[var(--muted)]">
                    Next, you&apos;ll continue to Cashfree&apos;s secure checkout. Your place is confirmed
                    once payment succeeds.
                  </p>
                </>
              )}
            </div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={cancelConfirmation}
                disabled={submitting}
                autoFocus
                className="min-h-12 rounded-xl bg-[var(--surface-soft)] px-5 font-semibold transition-colors hover:bg-[var(--background)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Review details
              </button>
              <button
                type="button"
                onClick={confirmRegistration}
                disabled={submitting}
                className="min-h-12 rounded-xl bg-[var(--accent)] px-5 font-bold text-[var(--button-foreground)] shadow-lg shadow-[var(--accent)]/10 transition-all hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Confirm and submit"}
              </button>
            </div>
          </div>
        </dialog>
          </>
        )}
      </div>
      </div>
      </div>
    </motion.section>
  );
}