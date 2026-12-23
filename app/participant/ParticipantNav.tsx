import Link from "next/link";

const links = [
  { href: "/home", label: "Events", key: "events" },
  { href: "/payments", label: "Payments", key: "payments" },
  { href: "/certificates", label: "Certificates", key: "certificates" },
  { href: "/profile", label: "Profile", key: "profile" },
] as const;

export default function ParticipantNav({
  active,
}: {
  active: (typeof links)[number]["key"];
}) {
  return (
    <nav className="mt-8 flex flex-wrap gap-3" aria-label="Your account">
      {links.map(({ href, label, key }) => (
        <Link
          key={key}
          href={href}
          aria-current={active === key ? "page" : undefined}
          className={`rounded-full border px-5 py-2.5 text-sm font-semibold transition-colors ${
            active === key
              ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--button-foreground)]"
              : "border-[var(--border)] hover:border-[var(--accent)]"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
