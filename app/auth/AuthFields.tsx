"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { LuEye, LuEyeOff, LuMail } from "react-icons/lu";

const labelClass = "block text-left text-sm font-semibold tracking-[-0.01em]";
const controlClass =
  "mt-2 block min-h-13 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-base font-normal text-[var(--foreground)] transition-colors hover:border-[rgb(185_255_102/45%)] focus-visible:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]";

export function Field({
  label,
  id,
  ...props
}: ComponentProps<"input"> & { label: string; id: string }) {
  return (
    <label htmlFor={id} className={labelClass}>
      {label}
      <input id={id} {...props} className={controlClass} />
    </label>
  );
}

export function EmailField() {
  return (
    <label htmlFor="email" className={labelClass}>
      Email
      <span className="relative mt-2 block">
        <LuMail
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--muted)]"
        />
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className={`${controlClass} mt-0 pl-10`}
        />
      </span>
    </label>
  );
}

export function SelectField({
  label,
  id,
  children,
}: {
  label: string;
  id: string;
  children: ReactNode;
}) {
  return (
    <label htmlFor={id} className={labelClass}>
      {label}
      <select
        id={id}
        name={id}
        required
        defaultValue=""
        className={`${controlClass} appearance-none`}
      >
        {children}
      </select>
    </label>
  );
}

export function PasswordField({
  label,
  id,
  autoComplete,
}: {
  label: string;
  id: string;
  autoComplete: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <label htmlFor={id} className={labelClass}>
      {label}
      <span className="relative mt-2 block">
        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          required
          minLength={8}
          autoComplete={autoComplete}
          className={`${controlClass} mt-0 pr-12`}
        />
        <button
          type="button"
          onClick={() => setVisible((open) => !open)}
          className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-[var(--muted)] transition-colors hover:text-[var(--accent)]"
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
        >
          {visible ? (
            <LuEyeOff aria-hidden="true" className="size-4" />
          ) : (
            <LuEye aria-hidden="true" className="size-4" />
          )}
        </button>
      </span>
    </label>
  );
}
