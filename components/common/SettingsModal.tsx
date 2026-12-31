"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  LogOut,
  Mail,
  Monitor,
  Palette,
  Settings,
  Type,
  User,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";
import {
  FONT_SIZE_OPTIONS,
  THEME_OPTIONS,
  type ThemePreference,
  useThemeSettings,
} from "@/lib/theme";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  userDisplay?: string;
  userEmail?: string;
}

const THEME_PREVIEW_SWATCHES: Record<
  Exclude<ThemePreference, "system">,
  { bg: string; surface: string; border: string; accent: string; text: string }
> = {
  light: {
    bg: "#F4F2EE",
    surface: "#FBFAF8",
    border: "#E4E0D8",
    accent: "#1F6F5F",
    text: "#1F1D1A",
  },
  dark: {
    bg: "#141311",
    surface: "#1C1B18",
    border: "#2E2C27",
    accent: "#5BC0A8",
    text: "#ECE8E0",
  },
  sage: {
    bg: "#EFF3EE",
    surface: "#F8FAF7",
    border: "#D5E0D4",
    accent: "#2D6A4F",
    text: "#1A221B",
  },
  slate: {
    bg: "#11151B",
    surface: "#181D25",
    border: "#2B3442",
    accent: "#5EA8D6",
    text: "#E6ECF5",
  },
};

export default function SettingsModal({
  open,
  onClose,
  userDisplay,
  userEmail,
}: SettingsModalProps) {
  const router = useRouter();
  const supabase = createClient();
  const { theme, fontSize, setTheme, setFontSize } = useThemeSettings();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    await supabase.auth.signOut();
    onClose();
    router.push("/login");
    router.refresh();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      labelledBy="settings-modal-title"
      className="max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-4 px-6 py-5 sm:px-7 border-b border-border flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-md bg-accent-soft text-accent inline-flex items-center justify-center">
            <Settings className="w-4 h-4" />
          </span>
          <div>
            <h2
              id="settings-modal-title"
              className="text-base font-semibold text-foreground leading-tight"
            >
              Settings
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Personalize your appearance and account preferences
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="p-2 rounded-md text-muted hover:text-foreground hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <div className="p-6 sm:p-7 space-y-7 overflow-y-auto flex-1">
        {/* Account */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-muted" />
            <h3 className="text-sm font-semibold text-foreground">Account</h3>
          </div>

          <div className="rounded-lg border border-border bg-surface-2/60 p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-accent-soft text-accent font-semibold text-sm flex items-center justify-center flex-shrink-0 border border-border">
              {(userDisplay || userEmail || "U").slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 space-y-0.5">
              {userDisplay && userDisplay !== userEmail && (
                <p className="text-sm font-semibold text-foreground truncate">
                  {userDisplay}
                </p>
              )}
              <p className="text-xs text-muted inline-flex items-center gap-1.5 truncate max-w-full">
                <Mail className="w-3.5 h-3.5 flex-shrink-0 text-faint" />
                <span className="truncate">
                  {userEmail || userDisplay || "Signed in"}
                </span>
              </p>
            </div>
          </div>
        </section>

        {/* Themes */}
        <section className="space-y-3.5 border-t border-border pt-6">
          <div className="flex items-start gap-2">
            <Palette className="w-4 h-4 text-muted mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">Theme</h3>
              <p className="text-xs text-muted mt-0.5">
                Choose a color palette. Saved automatically in this browser.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {THEME_OPTIONS.map((opt) => {
              const active = theme === opt.value;
              const preview =
                opt.value !== "system"
                  ? THEME_PREVIEW_SWATCHES[opt.value]
                  : null;

              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTheme(opt.value)}
                  aria-pressed={active}
                  className={`group flex flex-col gap-3 rounded-lg border p-3.5 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    active
                      ? "border-accent bg-accent-soft/60 ring-1 ring-accent/25"
                      : "border-border bg-surface hover:border-border-strong hover:bg-surface-2/60"
                  }`}
                >
                  {/* Mini theme preview bar */}
                  {preview ? (
                    <div
                      className="w-full h-10 rounded-md border p-2 flex items-center justify-between gap-2"
                      style={{
                        backgroundColor: preview.bg,
                        borderColor: preview.border,
                      }}
                    >
                      <div
                        className="h-full flex-1 rounded-sm border flex items-center gap-1.5 px-2"
                        style={{
                          backgroundColor: preview.surface,
                          borderColor: preview.border,
                        }}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: preview.accent }}
                        />
                        <span
                          className="h-1.5 w-10 rounded-full opacity-70"
                          style={{ backgroundColor: preview.text }}
                        />
                      </div>
                      <span
                        className="h-4 w-8 rounded-sm flex-shrink-0"
                        style={{ backgroundColor: preview.accent }}
                      />
                    </div>
                  ) : (
                    <div className="w-full h-10 rounded-md border border-border bg-surface-2 flex items-center justify-center gap-2 text-xs font-medium text-muted">
                      <Monitor className="w-4 h-4 text-accent" />
                      <span>Follows OS light / dark</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {opt.label}
                      </p>
                      <p className="text-xs text-muted truncate">
                        {opt.description}
                      </p>
                    </div>
                    {active && (
                      <span className="w-5 h-5 rounded-full bg-accent text-accent-fg inline-flex items-center justify-center flex-shrink-0">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Font Size */}
        <section className="space-y-3.5 border-t border-border pt-6">
          <div className="flex items-start gap-2">
            <Type className="w-4 h-4 text-muted mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Font size
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Adjust base reading size across tables and forms.
              </p>
            </div>
          </div>

          <div
            role="radiogroup"
            aria-label="Font size"
            className="grid grid-cols-3 gap-1.5 rounded-md bg-surface-2 p-1.5 border border-border"
          >
            {FONT_SIZE_OPTIONS.map((opt) => {
              const active = fontSize === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setFontSize(opt.value)}
                  className={`rounded-md py-2.5 px-3 text-center transition-all min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    active
                      ? "bg-surface text-foreground border border-border shadow-sm font-semibold"
                      : "border border-transparent text-muted hover:text-foreground font-medium"
                  }`}
                >
                  <span className="block text-xs">{opt.label}</span>
                  <span className="block text-[11px] font-mono text-faint mt-0.5">
                    {opt.px}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Separated Footer: Logout on left, Done on right */}
      <div className="px-6 py-4 sm:px-7 border-t border-border bg-surface-2/60 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 flex-shrink-0">
        <Button
          variant="destructive"
          size="sm"
          loading={loggingOut}
          onClick={handleLogout}
          className="w-full sm:w-auto"
        >
          {!loggingOut && <LogOut className="w-3.5 h-3.5" />}
          {loggingOut ? "Signing out..." : "Sign out"}
        </Button>

        <Button
          variant="primary"
          size="sm"
          onClick={onClose}
          className="w-full sm:w-auto"
        >
          Done
        </Button>
      </div>
    </Dialog>
  );
}
