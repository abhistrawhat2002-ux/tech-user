"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { LuShieldCheck, LuSparkles } from "react-icons/lu";
import heroImage from "../../hero.png";

const perks = [
  { icon: LuSparkles, text: "One account for every event" },
  { icon: LuShieldCheck, text: "Your details stay private" },
];

export default function AuthShell({
  eyebrow,
  heading,
  description,
  alignTop = false,
  flushTop = false,
  children,
}: {
  eyebrow: string;
  heading: string;
  description: string;
  alignTop?: boolean;
  flushTop?: boolean;
  children: ReactNode;
}) {
  const pageStartsAtTop = alignTop || flushTop;

  return (
    <main
      className={`auth-page ${pageStartsAtTop ? "auth-page-top" : ""} bg-[var(--background)] lg:grid lg:grid-cols-2`}
    >
      <aside
        className={`relative min-h-[26rem] overflow-hidden bg-black px-6 pb-10 pt-28 text-white sm:px-10 lg:sticky lg:top-0 lg:flex lg:h-full lg:flex-col lg:px-14 lg:pb-12 ${
          alignTop
            ? "flex flex-col items-start justify-end text-left lg:pt-12"
            : "lg:justify-end"
        }`}
      >
        <div aria-hidden="true" className="absolute inset-0">
          <Image
            src={heroImage}
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/30" />
        </div>
        <motion.div
          className={`relative ${alignTop ? "w-full max-w-lg text-left" : ""}`}
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="text-sm font-bold">{eyebrow} TECH SAMPRATHI 2K27</p>
          <h1 className="mt-5 text-[clamp(2.25rem,5.5vw,4.5rem)] font-black leading-[0.95] tracking-[-0.05em]">
            {heading}.
          </h1>
          <p className="mt-6 max-w-md text-base font-medium leading-relaxed sm:text-lg">
            {description}
          </p>
          <ul className="mt-8 hidden flex-col gap-3 font-semibold lg:flex">
            {perks.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3">
                <Icon aria-hidden="true" className="size-5 shrink-0" />
                {text}
              </li>
            ))}
          </ul>
        </motion.div>
      </aside>

      <section
        className={`flex justify-center px-6 sm:px-10 ${
          alignTop
            ? "items-center pt-[82px] pb-12"
            : "items-center py-12 lg:py-28"
        }`}
      >
        <motion.div
          className={`w-full max-w-lg ${alignTop ? "text-center" : ""}`}
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.div>
      </section>
    </main>
  );
}