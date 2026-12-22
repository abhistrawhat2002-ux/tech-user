"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LuArrowDown, LuChevronRight, LuList, LuX } from "react-icons/lu";

export type PageSection = {
  id: string;
  label: string;
  number: string;
};

export default function EventStepNav({ sections }: { sections: PageSection[] }) {
  const [helpOpen, setHelpOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const navRef = useRef<HTMLDivElement>(null);

  const prefersReducedMotion = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Track which section is in view, so the arrow moves to the next one.
  useEffect(() => {
    const update = () => {
      const line = window.innerHeight * 0.35;
      let current = 0;

      sections.forEach((section, index) => {
        const element = document.getElementById(section.id);
        if (element && element.getBoundingClientRect().top <= line) {
          current = index;
        }
      });

      setActiveIndex(current);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [sections]);

  const scrollToSection = useCallback((id: string) => {
    const element = document.getElementById(id);
    if (!element) return;

    element.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start",
    });
  }, []);

  // Toggle: jump to the next section (wraps back to the first one).
  const goToNextSection = () => {
    const nextIndex = (activeIndex + 1) % sections.length;
    scrollToSection(sections[nextIndex].id);
  };

  // Close the help panel with Escape or a click outside it.
  useEffect(() => {
    if (!helpOpen) return;

    const onKeyDown = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key === "Escape") setHelpOpen(false);
    };

    const onPointerDown = (pointerEvent: PointerEvent) => {
      if (!navRef.current?.contains(pointerEvent.target as Node)) {
        setHelpOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [helpOpen]);

  const nextSection = sections[(activeIndex + 1) % sections.length];

  return (
    <div
      ref={navRef}
      className="fixed bottom-2 right-3 z-40 flex flex-col items-end gap-3 sm:right-6"
    >
      <AnimatePresence>
        {helpOpen && (
          <motion.div
            id="event-table-of-contents"
            key="event-table-of-contents"
            initial={{ opacity: 0, y: 18, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.95 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="max-h-[calc(100dvh-7rem)] w-[min(19rem,calc(100vw-1.5rem))] origin-bottom-right overflow-y-auto rounded-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-[0_24px_60px_rgb(0_0_0/45%)]"
            role="region"
            aria-label="Event table of contents"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
                  On this page
                </p>
                <p className="mt-0.5 text-sm font-semibold tracking-[-0.02em]">
                  Jump to a section
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="grid size-8 place-items-center rounded-full border border-[var(--border)] text-[var(--muted)] transition-colors hover:text-[var(--accent)]"
                aria-label="Close help"
              >
                <LuX aria-hidden="true" className="size-4" />
              </button>
            </div>

            <nav aria-label="Event detail sections">
              <ol className="mt-2 flex flex-col">
                {sections.map((section, index) => (
                  <li key={section.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setHelpOpen(false);
                        scrollToSection(section.id);
                      }}
                      aria-current={index === activeIndex ? "location" : undefined}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[13px] leading-tight transition-colors hover:bg-[rgb(185_255_102/10%)] ${
                        index === activeIndex
                          ? "bg-[rgb(185_255_102/14%)] text-[var(--foreground)]"
                          : "text-[var(--muted)]"
                      }`}
                    >
                      <span className="text-[10px] font-bold tabular-nums text-[var(--accent)]">
                        {section.number}
                      </span>
                      <span className="flex-1">{section.label}</span>
                      <LuChevronRight
                        aria-hidden="true"
                        className="size-3.5 shrink-0 opacity-50"
                      />
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setHelpOpen((open) => !open)}
        aria-expanded={helpOpen}
        aria-controls="event-table-of-contents"
        className="grid size-12 place-items-center rounded-full border border-[rgb(185_255_102/40%)] bg-[var(--surface)] text-[var(--accent)] shadow-[0_12px_30px_rgb(0_0_0/40%)] transition-transform duration-200 hover:-translate-y-0.5"
        title="Table of contents"
      >
        <LuList aria-hidden="true" className="size-5" />
        <span className="sr-only">Open table of contents</span>
      </button>

      <button
        type="button"
        onClick={goToNextSection}
        className="grid size-12 place-items-center rounded-full bg-[var(--accent)] text-[var(--button-foreground)] shadow-[0_12px_30px_rgb(185_255_102/35%)] transition-transform duration-200 hover:-translate-y-0.5"
        title={`Next: ${nextSection?.label ?? "top of page"}`}
      >
        <LuArrowDown aria-hidden="true" className="size-5" />
        <span className="sr-only">
          Next section: {nextSection?.label ?? "top of page"}
        </span>
      </button>
    </div>
  );
}
