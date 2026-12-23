"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type RegistrationPaymentStatus =
  | "pending"
  | "success"
  | "failed"
  | "expired"
  | "not_required"
  | null;

export type EventRegistrationStatus = {
  id: string;
  referenceCode: string;
  paymentStatus: RegistrationPaymentStatus;
};

type RegistrationStatusContextValue = {
  ready: boolean;
  registrations: Record<string, EventRegistrationStatus>;
};

const RegistrationStatusContext = createContext<RegistrationStatusContextValue>({
  ready: false,
  registrations: {},
});

export function useRegistrationStatuses() {
  return useContext(RegistrationStatusContext);
}

export default function RegistrationStatusProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [registrations, setRegistrations] = useState<
    Record<string, EventRegistrationStatus>
  >({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function refreshStatuses() {
      try {
        const response = await fetch("/api/events/registrations", {
          cache: "no-store",
        });
        if (response.status === 401) {
          if (active) setRegistrations({});
          return;
        }

        const result = (await response.json()) as {
          registrations?: Record<string, EventRegistrationStatus>;
          error?: string;
        };
        if (!response.ok) {
          throw new Error(result.error ?? "Registration status could not be checked.");
        }
        if (active) setRegistrations(result.registrations ?? {});
      } catch (error) {
        if (!active) return;
        console.error("[event registration] event-card status lookup failed:", error);
        setRegistrations({});
      } finally {
        if (active) setReady(true);
      }
    }

    const handleFocus = () => {
      void refreshStatuses();
    };

    window.addEventListener("focus", handleFocus);
    void refreshStatuses();
    return () => {
      active = false;
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  return (
    <RegistrationStatusContext.Provider value={{ ready, registrations }}>
      {children}
    </RegistrationStatusContext.Provider>
  );
}
