"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Monitor, Moon, Palette, Sun } from "lucide-react";
import { THEME_OPTIONS, useThemeSettings } from "@/lib/theme";

export default function ThemeToggle() {
  const { theme, resolvedTheme, mounted, setTheme } = useThemeSettings();
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  const isDarkResolved = resolvedTheme === "dark" || resolvedTheme === "slate";

  const quickToggle = () => {
    setTheme(isDarkResolved ? "light" : "dark");
  };

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <div className="inline-flex items-center rounded-md border border-border bg-surface shadow-sm">
        <button
          type="button"
          onClick={quickToggle}
          aria-label={`Switch to ${isDarkResolved ? "light" : "dark"} theme`}
          title={`Switch to ${isDarkResolved ? "light" : "dark"} theme (current: ${
            mounted ? theme : "system"
          })`}
          className="inline-flex items-center justify-center h-9 w-9 rounded-l-md text-muted hover:text-foreground hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {mounted && isDarkResolved ? (
            <Moon className="w-4 h-4" />
          ) : (
            <Sun className="w-4 h-4" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Theme options"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          title="Choose theme"
          className="inline-flex items-center justify-center h-9 w-7 border-l border-border rounded-r-md text-faint hover:text-foreground hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      {menuOpen && (
        <div
          role="menu"
          aria-label="Theme selection"
          className="absolute right-0 top-full mt-1.5 w-48 rounded-md border border-border bg-surface shadow-sm py-1.5 z-50"
        >
          <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-faint flex items-center gap-1.5">
            <Palette className="w-3 h-3" /> Theme
          </div>
          {THEME_OPTIONS.map((opt) => {
            const active = theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setTheme(opt.value);
                  setMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-left hover:bg-surface-2 ${
                  active ? "text-accent" : "text-foreground"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  {opt.value === "system" ? (
                    <Monitor className="w-3.5 h-3.5 text-muted" />
                  ) : (
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-border-strong inline-block flex-shrink-0"
                      style={{
                        background: opt.swatchBg,
                        boxShadow: `inset 0 0 0 2px ${opt.swatchAccent}`,
                      }}
                    />
                  )}
                  <span>{opt.label}</span>
                </span>
                {active && <Check className="w-3.5 h-3.5 flex-shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
