"use client";

import { useEffect, useMemo, useRef, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { LuArrowUpRight, LuCreditCard, LuShieldCheck, LuUsers } from "react-icons/lu";
import type { PublicCourse } from "./public-data";
import type { EventRegistration } from "./data";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";

const years = ["1st year", "2nd year", "3rd year", "4th year", "PG / Other"];

const labelClass = "block text-lg font-semibold";
const controlClass =
  "mt-2 block min-h-14 w-full rounded-xl border-2 border-current/25 bg-transparent px-4 py-3 text-lg font-normal transition-colors hover:border-current/60 focus-visible:border-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current";
const boxClass = "min-w-0 border-t border-current/15 pt-5";
const legendClass = "flex items-center gap-2 text-xl font-bold sm:text-2xl";
const gridClass = "grid grid-cols-1 gap-6 md:grid-cols-2";

function Optional() {
  return <span className="ml-2 text-base font-normal opacity-70">Optional</span>;
}

type FieldProps = ComponentProps<"input"> & { label: string; wide?: boolean };

function Field({ label, wide, required, ...props }: FieldProps) {
  return (
    <label className={`${labelClass} ${wide ? "md:col-span-2" : ""}`}>
      {label} {required && <span>*</span>}
      <input {...props} required={required} className={controlClass} />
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
    <fieldset className={boxClass}>
      <legend className={legendClass}>
        <LuUsers aria-hidden="true" />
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
  academicCourses: PublicCourse[];
  sectionNumber: string;
  loginNext?: string;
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
  academicCourses,
  sectionNumber,
  loginNext,
}: EventRegistrationFormProps) {
  const [status, setStatus] = useState("");
  const [statusIsError, setStatusIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [userEmail, setUserEmail] = useState("");
  const [leaderName, setLeaderName] = useState("");
  const [memberTwoStarted, setMemberTwoStarted] = useState(false);
  const [memberThreeStarted, setMemberThreeStarted] = useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [confirmationDialogOpen, setConfirmationDialogOpen] = useState(false);
  const [transactionId, setTransactionId] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const paymentDialogRef = useRef<HTMLDialogElement>(null);
  const confirmationDialogRef = useRef<HTMLDialogElement>(null);
  const paymentAmount = registration.paymentAmount ?? 0;
  const upiId = registration.upiId ?? process.env.NEXT_PUBLIC_UPI_ID ?? "";
  const payee = registration.payee ?? "";
  const upiUri = useMemo(() => {
    if (paymentAmount <= 0 || !upiId) return null;

    const params = new URLSearchParams({
      pa: upiId,
      am: paymentAmount.toFixed(2),
      cu: "INR",
      tn: `${eventTitle} registration`.slice(0, 80),
    });
    if (payee.trim()) params.set("pn", payee.trim());
    return `upi://pay?${params.toString()}`;
  }, [eventTitle, payee, paymentAmount, upiId]);
  const isIndividual = registration.teamFormat === "individual";
  const hasMemberTwo = !isIndividual;
  const hasMemberThree =
    registration.teamFormat === "two-or-three" ||
    registration.teamFormat === "demo-team";

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    supabase.auth.getUser().then(async ({ data, error }) => {
      if (error) {
        setStatus(`Could not verify your account: ${error.message}`);
        setStatusIsError(true);
      } else if (data.user?.email) {
        setUserEmail(data.user.email);
        const fullName = data.user.user_metadata.full_name;
        if (typeof fullName === "string") setLeaderName(fullName);
      }
      setAuthLoading(false);
    }).catch((error: unknown) => {
      setStatus(error instanceof Error ? error.message : "Could not verify your event account.");
      setStatusIsError(true);
      setAuthLoading(false);
    });
  }, []);

  useEffect(() => {
    const dialog = paymentDialogRef.current;
    if (!dialog) return;
    if (paymentDialogOpen && !dialog.open) dialog.showModal();
    if (!paymentDialogOpen && dialog.open) dialog.close();
  }, [paymentDialogOpen]);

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
    if (paymentAmount > 0 && !upiUri) {
      setStatus("UPI payment details are not configured. Please contact the organizers.");
      setStatusIsError(true);
      return;
    }
    if (paymentAmount > 0) {
      setPaymentDialogOpen(true);
      return;
    }
    setConfirmationDialogOpen(true);
  }

  function cancelConfirmation() {
    setConfirmationDialogOpen(false);
    if (paymentAmount > 0) setPaymentDialogOpen(true);
  }

  function confirmRegistration() {
    setConfirmationDialogOpen(false);
    void submitRegistration(paymentAmount > 0 ? transactionId : "");
  }

  async function submitRegistration(paymentReference: string) {
    if (submitting) return;
    const form = formRef.current;
    if (!form || !form.reportValidity()) return;
    if (paymentAmount > 0 && !paymentReference.trim()) {
      setStatus("Enter the UTR or transaction reference from your UPI app.");
      setStatusIsError(true);
      return;
    }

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
      leaderYear: String(values.get("leaderYear") ?? ""),
      leaderMobile: String(values.get("leaderMobile") ?? "").trim(),
      leaderEmail: userEmail,
      academicCourseId: String(values.get("academicCourseId") ?? ""),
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
      if (paymentReference.trim() && result.id) {
        const { error: paymentError } = await supabase.rpc("submit_event_payment_reference", {
          p_registration_id: result.id,
          p_transaction_id: paymentReference.trim(),
        });
        if (paymentError) {
          form.reset();
          setLeaderName("");
          setMemberTwoStarted(false);
          setMemberThreeStarted(false);
          setPaymentDialogOpen(false);
          setConfirmationDialogOpen(false);
          setTransactionId("");
          setStatus(
            `Registration received for ${eventTitle}.${referenceText} The UTR could not be submitted: ${paymentError.message}. Do not register again; submit the reference from your Payments page or contact the organizers.`,
          );
          setStatusIsError(true);
          return;
        }
      }
      if (hasReferenceCode) {
        setStatus(
          `Registration received for ${eventTitle}. Reference: ${result.referenceCode}.${paymentReference.trim() ? " Your UTR was sent to the organizers for verification." : ""}`,
        );
        setStatusIsError(false);
      } else {
        setStatus(
          `Registration received for ${eventTitle}, but its five-digit reference is unavailable. Do not register again; contact the organizers.`,
        );
        setStatusIsError(true);
      }
      form.reset();
      setLeaderName("");
      setMemberTwoStarted(false);
      setMemberThreeStarted(false);
      setPaymentDialogOpen(false);
      setConfirmationDialogOpen(false);
      setTransactionId("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The registration could not be submitted.");
      setStatusIsError(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.section
      id="registration"
      className="scroll-mt-24 border-b border-[var(--border)] bg-[var(--surface)]"
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      <div className="event-shell py-20 sm:py-28">
      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)] lg:gap-16">
      <div className="lg:sticky lg:top-28">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
          {sectionNumber} · Registration · {eventTitle}
        </p>
        <h2 className="my-4 text-[clamp(1.4rem,2.8vw,2.25rem)] font-semibold leading-[1.05] tracking-[-0.04em]">
          {isIndividual ? "Join the challenge" : "Bring your team"}.
        </h2>
        <p className="text-lg leading-relaxed text-[var(--muted)] sm:text-xl">
          {registration.teamSize} · {registration.fee}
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

      <div className="min-w-0">
        {!isOpen && (
          <p className="mb-6 rounded-xl border border-current/20 p-4 text-lg" role="status">
            Registration is closed for this event.
          </p>
        )}
        <form
          ref={formRef}
          className="grid gap-8"
          onSubmit={handleSubmit}
          onChange={updateOptionalMemberRequirements}
          onInput={updateOptionalMemberRequirements}
        >
          <fieldset disabled={!isOpen || submitting || authLoading || !userEmail} className="contents">
        <div className={gridClass}>
          {!isIndividual && (
            <Field required label="Team name" name="teamName" autoComplete="organization-title" />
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
          />
          <label className={labelClass}>
            Academic course <Optional />
            <select name="academicCourseId" defaultValue="" className={controlClass}>
              <option value="" className="bg-white text-black">Select course</option>
              {academicCourses.map((course) => (
                <option key={course.id} value={course.id} className="bg-white text-black">
                  {course.name}{course.code ? ` (${course.code})` : ""}
                </option>
              ))}
            </select>
          </label>
          <Field
            required
            label={isIndividual ? "Participant department" : "Leader department"}
            name="leaderDepartment"
          />
          <label className={labelClass}>
            {isIndividual ? "Year of study" : "Leader year of study"} <span>*</span>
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

        <label className={labelClass}>
          Notes for the organizers <Optional />
          <textarea
            name="organizerNotes"
            rows={4}
            maxLength={1000}
            placeholder="Share a project title, accessibility request, or question."
            className={`${controlClass} resize-y`}
          />
        </label>

        <fieldset className={boxClass}>
          <legend className={legendClass}>
            <LuCreditCard aria-hidden="true" />
            Fee &amp; payment
          </legend>
          <div className="grid gap-4 text-lg leading-relaxed">
            <p>
              <strong>{registration.fee}</strong> · {registration.teamSize}
            </p>
            <p>
              {paymentAmount > 0
                ? "Pay by UPI in the next step, then enter your UTR. The organizers will verify the payment before marking it successful."
                : registration.paymentAmount === 0
                  ? "No payment is due for this event. Submit your registration to confirm your place."
                  : "The event fee has not been configured yet. Contact the organizers before submitting."}
            </p>
            {upiId && <p>UPI ID: <strong>{upiId}</strong></p>}
          </div>
        </fieldset>

        {authLoading && <p role="status" className="text-lg">Checking your event account...</p>}
        {!authLoading && !userEmail && (
          <p className="text-lg">
            You need to log in before registering.{" "}
            <Link
              href={`/login?next=${encodeURIComponent(loginNext ?? `/events/${eventId}#registration`)}`}
              className="font-semibold underline underline-offset-4"
            >
              Log in
            </Link>
          </p>
        )}
        <div className="flex items-start gap-3 text-lg">
          <LuShieldCheck aria-hidden="true" className="mt-1 shrink-0" />
          <span>Your registration details will be sent to the event organizers.</span>
        </div>
        {!authLoading && userEmail && isOpen && (
          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-16 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-current text-xl font-bold transition-colors hover:bg-current/10 disabled:cursor-not-allowed disabled:opacity-60"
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
        )}
        <p
          className="text-lg"
          role={statusIsError || !isSupabaseConfigured ? "alert" : "status"}
          aria-live="polite"
        >
          {status || (!isSupabaseConfigured ? "Supabase is not configured. Registration is unavailable." : "")}
        </p>
          </fieldset>
        </form>
        <dialog
          ref={paymentDialogRef}
          aria-labelledby="payment-dialog-title"
          onCancel={(event) => {
            if (submitting) event.preventDefault();
            else setPaymentDialogOpen(false);
          }}
          onClose={() => setPaymentDialogOpen(false)}
          className="fixed inset-0 m-auto max-h-[90dvh] w-[min(92vw,42rem)] max-w-none overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-0 text-[var(--foreground)] shadow-2xl backdrop:bg-black/70"
        >
          <div className="space-y-6 p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
                  Event payment
                </p>
                <h3 id="payment-dialog-title" className="mt-2 text-2xl font-bold">
                  Complete your payment
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPaymentDialogOpen(false)}
                disabled={submitting}
                className="rounded-full border border-[var(--border)] px-3 py-2 text-sm font-semibold disabled:opacity-50"
              >
                Close
              </button>
            </div>
            <div className="grid gap-6 sm:grid-cols-[220px_minmax(0,1fr)]">
              <div className="flex flex-col items-center gap-3">
                {upiUri && (
                  <div className="rounded-2xl bg-white p-3">
                    <QRCodeSVG value={upiUri} size={190} level="M" includeMargin />
                  </div>
                )}
                <p className="text-center text-sm text-[var(--muted)]">
                  Scan this QR with your UPI app.
                </p>
              </div>
              <div className="space-y-4">
                <p className="text-sm text-[var(--muted)]">Amount to pay</p>
                <p className="text-2xl font-bold">₹{paymentAmount.toLocaleString("en-IN")}</p>
                {payee && <p className="text-sm">{payee}</p>}
                <div>
                  <p className="text-sm text-[var(--muted)]">UPI ID</p>
                  <p className="break-all font-semibold">{upiId}</p>
                </div>
                {upiUri && (
                  <a
                    href={upiUri}
                    className="inline-flex min-h-11 items-center rounded-full border border-[var(--border)] px-4 text-sm font-semibold underline underline-offset-4"
                  >
                    Open UPI app
                  </a>
                )}
                <p className="text-sm leading-relaxed text-[var(--muted)]">
                  After paying, enter the UTR shown in your UPI app. Payment remains pending
                  until the organizers verify it.
                </p>
                <Field
                  label="UPI UTR / transaction reference"
                  name="utr"
                  required
                  maxLength={120}
                  autoComplete="off"
                  value={transactionId}
                  onChange={(event) => setTransactionId(event.target.value)}
                  placeholder="Enter your UTR"
                />
              </div>
            </div>
            {statusIsError && status && (
              <p role="alert" className="rounded-xl border border-red-500/50 p-3 text-sm">
                {status}
              </p>
            )}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setPaymentDialogOpen(false)}
                disabled={submitting}
                className="min-h-12 rounded-full border border-[var(--border)] px-5 font-semibold disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setPaymentDialogOpen(false);
                  setConfirmationDialogOpen(true);
                }}
                disabled={submitting || !transactionId.trim()}
                className="min-h-12 rounded-full bg-[var(--accent)] px-5 font-bold text-[var(--button-foreground)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Review submission
              </button>
            </div>
          </div>
        </dialog>
        <dialog
          ref={confirmationDialogRef}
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
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
                Confirm registration
              </p>
              <h3 id="registration-confirmation-title" className="mt-2 text-2xl font-bold">
                Ready to submit?
              </h3>
            </div>
            <div id="registration-confirmation-description" className="space-y-3 text-sm leading-relaxed">
              <p>
                Submit your registration for <strong>{eventTitle}</strong> with the details you entered?
              </p>
              {paymentAmount > 0 && (
                <>
                  <p>Payment amount: <strong>₹{paymentAmount.toLocaleString("en-IN")}</strong></p>
                  <p>UPI reference: <strong className="break-all">{transactionId}</strong></p>
                  <p className="text-[var(--muted)]">
                    Payment will remain pending until the organizers verify it.
                  </p>
                </>
              )}
            </div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={cancelConfirmation}
                disabled={submitting}
                className="min-h-12 rounded-full border border-[var(--border)] px-5 font-semibold disabled:opacity-50"
              >
                {paymentAmount > 0 ? "Back to payment" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={confirmRegistration}
                disabled={submitting}
                className="min-h-12 rounded-full bg-[var(--accent)] px-5 font-bold text-[var(--button-foreground)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Confirm and submit"}
              </button>
            </div>
          </div>
        </dialog>
      </div>
      </div>
      </div>
    </motion.section>
  );
}