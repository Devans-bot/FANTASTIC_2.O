"use client";

import { useCallback, useEffect, useState } from "react";

export type ThemePreference = "light" | "dark" | "sage" | "slate" | "system";
export type ResolvedTheme = "light" | "dark" | "sage" | "slate";
export type FontSizePreference = "sm" | "md" | "lg";

export const THEME_STORAGE_KEY = "f2o-theme";
export const FONT_SIZE_STORAGE_KEY = "f2o-font-size";
const THEME_EVENT = "f2o-theme-settings-change";

export const THEME_OPTIONS: Array<{
  value: ThemePreference;
  label: string;
  description: string;
  swatchBg: string;
  swatchAccent: string;
}> = [
  {
    value: "light",
    label: "Warm Paper",
    description: "Off-white editorial light",
    swatchBg: "#F4F2EE",
    swatchAccent: "#1F6F5F",
  },
  {
    value: "dark",
    label: "Charcoal",
    description: "Warm low-glare dark",
    swatchBg: "#141311",
    swatchAccent: "#5BC0A8",
  },
  {
    value: "sage",
    label: "Sage",
    description: "Soft botanical green",
    swatchBg: "#EFF3EE",
    swatchAccent: "#2D6A4F",
  },
  {
    value: "slate",
    label: "Midnight Slate",
    description: "Cool slate & ocean blue",
    swatchBg: "#11151B",
    swatchAccent: "#5EA8D6",
  },
  {
    value: "system",
    label: "System",
    description: "Match device appearance",
    swatchBg: "linear-gradient(135deg, #F4F2EE 50%, #141311 50%)",
    swatchAccent: "#1F6F5F",
  },
];

export const FONT_SIZE_OPTIONS: Array<{
  value: FontSizePreference;
  label: string;
  px: string;
}> = [
  { value: "sm", label: "Compact", px: "14px" },
  { value: "md", label: "Default", px: "15px" },
  { value: "lg", label: "Large", px: "16px" },
];

export function getSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function readStoredTheme(): ThemePreference {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (
      raw === "light" ||
      raw === "dark" ||
      raw === "sage" ||
      raw === "slate" ||
      raw === "system"
    ) {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return "system";
}

export function readStoredFontSize(): FontSizePreference {
  try {
    const raw = localStorage.getItem(FONT_SIZE_STORAGE_KEY);
    if (raw === "sm" || raw === "md" || raw === "lg") {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return "md";
}

export function applyThemeToDom(pref: ThemePreference): ResolvedTheme {
  const resolved: ResolvedTheme = pref === "system" ? getSystemTheme() : pref;
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-theme", resolved);
  }
  return resolved;
}

export function applyFontSizeToDom(size: FontSizePreference) {
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-font-size", size);
  }
}

export function useThemeSettings() {
  const [theme, setThemeState] = useState<ThemePreference>("system");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");
  const [fontSize, setFontSizeState] = useState<FontSizePreference>("md");
  const [mounted, setMounted] = useState(false);

  const syncFromStorage = useCallback(() => {
    const nextTheme = readStoredTheme();
    const nextSize = readStoredFontSize();
    setThemeState(nextTheme);
    setResolvedTheme(applyThemeToDom(nextTheme));
    setFontSizeState(nextSize);
    applyFontSizeToDom(nextSize);
  }, []);

  useEffect(() => {
    syncFromStorage();
    setMounted(true);

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleMediaChange = () => {
      if (readStoredTheme() === "system") {
        setResolvedTheme(applyThemeToDom("system"));
      }
    };
    media.addEventListener("change", handleMediaChange);

    const handleStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY || e.key === FONT_SIZE_STORAGE_KEY) {
        syncFromStorage();
      }
    };
    const handleCustom = () => syncFromStorage();

    window.addEventListener("storage", handleStorage);
    window.addEventListener(THEME_EVENT, handleCustom);

    return () => {
      media.removeEventListener("change", handleMediaChange);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(THEME_EVENT, handleCustom);
    };
  }, [syncFromStorage]);

  const setTheme = useCallback((next: ThemePreference) => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
    setThemeState(next);
    setResolvedTheme(applyThemeToDom(next));
    window.dispatchEvent(new Event(THEME_EVENT));
  }, []);

  const setFontSize = useCallback((next: FontSizePreference) => {
    try {
      localStorage.setItem(FONT_SIZE_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
    setFontSizeState(next);
    applyFontSizeToDom(next);
    window.dispatchEvent(new Event(THEME_EVENT));
  }, []);

  return {
    theme,
    resolvedTheme,
    fontSize,
    mounted,
    setTheme,
    setFontSize,
  };
}
