"use client";

import { useRef } from "react";
import { useServerInsertedHTML } from "next/navigation";

const THEME_PREFERENCE_SCRIPT = `try {
  const savedTheme = window.localStorage.getItem("nnrg-color-theme");
  if (savedTheme === "light" || savedTheme === "dark") {
    document.documentElement.dataset.theme = savedTheme;
    document.documentElement.style.colorScheme = savedTheme;
  }
} catch (error) {
  console.error("Unable to restore the theme preference.", error);
}`;

export default function ThemePreferenceScript() {
  const inserted = useRef(false);

  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return <script dangerouslySetInnerHTML={{ __html: THEME_PREFERENCE_SCRIPT }} />;
  });

  return null;
}
