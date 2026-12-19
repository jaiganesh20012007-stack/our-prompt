"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { ThemePreference } from "@/types";

interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: "dark" | "light";
  setTheme: (theme: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  resolvedTheme: "dark",
  setTheme: () => {},
});

const STORAGE_KEY = "ourprompt_theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>("dark");
  const [resolvedTheme, setResolvedTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as ThemePreference | null;
    if (saved === "dark" || saved === "light" || saved === "system") {
      const frame = requestAnimationFrame(() => setThemeState(saved));
      return () => cancelAnimationFrame(frame);
    }
  }, []);

  useEffect(() => {
    const apply = () => {
      let effective: "dark" | "light" = "dark";
      if (theme === "system") {
        effective = window.matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark";
      } else {
        effective = theme;
      }
      const frame = requestAnimationFrame(() => setResolvedTheme(effective));
      const root = document.documentElement;
      root.classList.remove("dark", "light");
      root.classList.add(effective);
      return () => cancelAnimationFrame(frame);
    };

    apply();

    if (theme === "system") {
      const media = window.matchMedia("(prefers-color-scheme: light)");
      media.addEventListener("change", apply);
      return () => media.removeEventListener("change", apply);
    }
  }, [theme]);

  const setTheme = (next: ThemePreference) => {
    setThemeState(next);
    localStorage.setItem(STORAGE_KEY, next);
  };

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
