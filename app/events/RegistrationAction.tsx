"use client";

import Link from "next/link";
import { LuArrowUpRight, LuCircleCheck } from "react-icons/lu";
import { useRegistrationStatuses } from "./RegistrationStatusProvider";

type Props = {
  eventId: string;
  eventTitle: string;
  registerLabel: string;
  ariaLabel: string;
  className: string;
  registeredClassName: string;
  closedClassName: string;
  isOpen: boolean;
  unavailableLabel: string;
};

export default function RegistrationAction({
  eventId,
  eventTitle,
  registerLabel,
  ariaLabel,
  className,
  registeredClassName,
  closedClassName,
  isOpen,
  unavailableLabel,
}: Props) {
  const { registrations } = useRegistrationStatuses();
  const registration = registrations[eventId];

  if (
    registration?.paymentStatus === "success" ||
    registration?.paymentStatus === "not_required"
  ) {
    return (
      <span
        className={registeredClassName}
        role="status"
        aria-label={`Registered for ${eventTitle}`}
      >
        <LuCircleCheck aria-hidden="true" className="size-5 shrink-0" />
        Registered
      </span>
    );
  }

  if (registration) {
    if (!registration.paymentStatus) {
      return (
        <Link
          href={`/registration?${new URLSearchParams({ event: eventId }).toString()}`}
          className={className}
          aria-label={`View your registration for ${eventTitle}`}
        >
          View registration
          <LuArrowUpRight aria-hidden="true" className="size-5 shrink-0" />
        </Link>
      );
    }

    const paymentLabel =
      registration.paymentStatus === "failed" ||
      registration.paymentStatus === "expired"
        ? "Retry payment"
        : "Complete payment";
    return (
      <Link
        href="/payments"
        className={className}
        aria-label={`${paymentLabel} for ${eventTitle}`}
      >
        {paymentLabel}
        <LuArrowUpRight aria-hidden="true" className="size-5 shrink-0" />
      </Link>
    );
  }

  if (!isOpen) {
    return (
      <span className={closedClassName} role="status">
        {unavailableLabel}
      </span>
    );
  }

  return (
    <Link
      href={`/registration?${new URLSearchParams({ event: eventId }).toString()}`}
      className={className}
      aria-label={ariaLabel}
    >
      {registerLabel}
      <LuArrowUpRight aria-hidden="true" className="size-5 shrink-0" />
    </Link>
  );
}
