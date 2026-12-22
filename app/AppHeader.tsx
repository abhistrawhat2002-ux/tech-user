"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { LuMoon, LuSun } from "react-icons/lu";

export default function AppHeader() {
  function toggleTheme() {
    const currentTheme =
      document.documentElement.dataset.theme === "light" ? "light" : "dark";
    const nextTheme = currentTheme === "light" ? "dark" : "light";

    document.documentElement.dataset.theme = nextTheme;
    document.documentElement.style.colorScheme = nextTheme;

    try {
      window.localStorage.setItem("nnrg-color-theme", nextTheme);
    } catch (error) {
      console.error("Unable to save the theme preference.", error);
    }
  }

  return (
    <motion.header
      className="site-header"
      style={{
        backdropFilter: "blur(28px) saturate(185%)",
        WebkitBackdropFilter: "blur(28px) saturate(185%)",
      }}
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link className="brand" href="/" aria-label="NNRG home">
        <span className="brand-wordmark">NNRG</span>
      </Link>
      <nav className="navigation" aria-label="Main navigation">
        <Link href="/#about">The fest</Link>
        <Link href="/#events">Events</Link>
        <Link href="/login">Log in</Link>
        <Link href="/register">Register</Link>
      </nav>
      <button
        className="theme-toggle"
        type="button"
        aria-label="Toggle color theme"
        title="Switch between light and dark modes"
        onClick={toggleTheme}
      >
        <span className="theme-toggle-icon theme-toggle-sun" aria-hidden="true">
          <LuSun />
        </span>
        <span className="theme-toggle-icon theme-toggle-moon" aria-hidden="true">
          <LuMoon />
        </span>
      </button>
    </motion.header>
  );
}