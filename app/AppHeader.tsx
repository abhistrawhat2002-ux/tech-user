"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { LuMenu, LuMoon, LuSun, LuUserRound, LuX } from "react-icons/lu";
import type { User } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";

type HeaderAccount = {
  name: string;
  avatarUrl: string | null;
};

function getHeaderAccount(user: User | null): HeaderAccount | null {
  if (!user) return null;

  const metadataName = user.user_metadata.full_name;
  const name =
    typeof metadataName === "string" && metadataName.trim()
      ? metadataName.trim()
      : user.email ?? "Account";
  const metadataAvatar = user.user_metadata.avatar_url ?? user.user_metadata.picture;
  let avatarUrl: string | null = null;
  if (typeof metadataAvatar === "string") {
    try {
      const parsed = new URL(metadataAvatar);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        avatarUrl = parsed.toString();
      }
    } catch {
      avatarUrl = null;
    }
  }

  return { name, avatarUrl };
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "U";
}

export default function AppHeader() {
  const [account, setAccount] = useState<HeaderAccount | null>(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let active = true;
    let authEventVersion = 0;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      authEventVersion += 1;
      if (!active) return;
      setAccount(getHeaderAccount(session?.user ?? null));
      setAuthReady(true);
    });

    const lookupVersion = authEventVersion;
    supabase.auth.getUser().then(({ data, error }) => {
      if (!active || authEventVersion !== lookupVersion) return;
      if (error) {
        console.error("[header] Could not verify the signed-in user:", error.message);
      }
      setAccount(getHeaderAccount(error ? null : data.user));
      setAuthReady(true);
    }).catch((error: unknown) => {
      if (!active || authEventVersion !== lookupVersion) return;
      console.error(
        "[header] Could not verify the signed-in user:",
        error instanceof Error ? error.message : error,
      );
      setAccount(null);
      setAuthReady(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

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

  const closeMenu = () => setMenuOpen(false);
  const navLinks = (
    <>
      <Link href="/#about" onClick={closeMenu}>
        The fest
      </Link>
      <Link href="/#events" onClick={closeMenu}>
        Events
      </Link>
      {authReady && account ? (
        <Link href="/home" onClick={closeMenu}>
          My events
        </Link>
      ) : authReady ? (
        <>
          <Link href="/login" onClick={closeMenu}>
            Log in
          </Link>
          <Link href="/register" onClick={closeMenu}>
            Register
          </Link>
        </>
      ) : null}
    </>
  );

  return (
    <motion.header
      className="site-header"
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link className="brand" href="/" aria-label="NNRG home">
        <span className="brand-wordmark">NNRG</span>
      </Link>
      <nav className="navigation" aria-label="Main navigation">
        {navLinks}
      </nav>
      <div className="header-actions">
        {authReady && account && (
          <Link
            href="/profile"
            className="header-account"
            aria-label={`Signed in as ${account.name}. Open your profile.`}
            title={`Signed in as ${account.name}`}
          >
            <span className="header-avatar" aria-hidden="true">
              {account.avatarUrl ? (
                <Image
                  src={account.avatarUrl}
                  alt=""
                  width={32}
                  height={32}
                  unoptimized
                  className="header-avatar-image"
                />
              ) : (
                <span className="header-avatar-initials">{getInitials(account.name)}</span>
              )}
            </span>
            <span className="header-account-copy">
              <span className="header-account-name">{account.name}</span>
              <span className="header-account-state">Signed in</span>
            </span>
            <LuUserRound className="header-account-profile-icon" aria-hidden="true" />
          </Link>
        )}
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
        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <LuX /> : <LuMenu />}
        </button>
      </div>
      {menuOpen && (
        <nav
          id="mobile-navigation"
          className="mobile-navigation"
          aria-label="Mobile navigation"
        >
          {navLinks}
        </nav>
      )}
    </motion.header>
  );
}