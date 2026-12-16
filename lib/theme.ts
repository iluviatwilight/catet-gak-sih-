"use client";

export type ThemeMode = "light" | "dark";

const THEME_STORAGE_KEY = "catet:theme:v1";

export function getSavedTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return raw === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function applyTheme(mode: ThemeMode): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (mode === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
}

export function setSavedTheme(mode: ThemeMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    applyTheme(mode);
    window.dispatchEvent(
      new CustomEvent<ThemeMode>("catet:theme-setting", { detail: mode })
    );
  } catch {
  }
}