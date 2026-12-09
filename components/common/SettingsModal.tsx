"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  LogOut,
  Mail,
  Monitor,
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
  useThemeSettings,
} from "@/lib/theme";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  userDisplay?: string;
  userEmail?: string;
}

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
      className="max-w-lg max-h-[90vh] flex flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-border flex-shrink-0">
        <div className="flex items-center gap-2">
          <Settings className="w-4 h-4 text-accent" />
          <h2
            id="settings-modal-title"
            className="text-base font-semibold text-foreground"
          >
            Settings
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="p-1.5 rounded-sm text-muted hover:text-foreground hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-6 space-y-6 overflow-y-auto flex-1">
        {/* Account */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-muted" />
            <h3 className="text-sm font-semibold text-foreground">Account</h3>
          </div>

          <div className="rounded-md border border-border bg-surface-2/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              {userDisplay && userDisplay !== userEmail && (
                <p className="text-sm font-semibold text-foreground truncate">
                  {userDisplay}
                </p>
              )}
              <p className="text-xs text-muted inline-flex items-center gap-1.5 truncate max-w-full">
                <Mail className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate">
                  {userEmail || userDisplay || "Signed in"}
                </span>
              </p>
            </div>

            <Button
              variant="destructive"
              size="sm"
              loading={loggingOut}
              onClick={handleLogout}
              className="w-full sm:w-auto flex-shrink-0"
            >
              {!loggingOut && <LogOut className="w-3.5 h-3.5" />}
              {loggingOut ? "Signing out..." : "Logout"}
            </Button>
          </div>
        </section>

        {/* Themes */}
        <section className="space-y-3 border-t border-border pt-5">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Themes</h3>
            <p className="text-xs text-muted">
              Choose your preferred color palette. Saved automatically in this
              browser.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {THEME_OPTIONS.map((opt) => {
              const active = theme === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTheme(opt.value)}
                  aria-pressed={active}
                  className={`flex items-center justify-between gap-3 rounded-md border px-3.5 py-2.5 text-left transition-all min-h-[48px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    active
                      ? "border-accent bg-accent-soft"
                      : "border-border bg-surface hover:border-border-strong hover:bg-surface-2"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {opt.value === "system" ? (
                      <span className="w-6 h-6 rounded-full border border-border-strong bg-surface-2 flex items-center justify-center flex-shrink-0">
                        <Monitor className="w-3.5 h-3.5 text-muted" />
                      </span>
                    ) : (
                      <span
                        className="w-6 h-6 rounded-full border border-border-strong flex-shrink-0"
                        style={{
                          background: opt.swatchBg,
                          boxShadow: `inset 0 0 0 3px ${opt.swatchAccent}`,
                        }}
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">
                        {opt.label}
                      </p>
                      <p className="text-[11px] text-muted truncate">
                        {opt.description}
                      </p>
                    </div>
                  </div>
                  {active && (
                    <Check className="w-4 h-4 text-accent flex-shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Font Size */}
        <section className="space-y-3 border-t border-border pt-5">
          <div className="flex items-center gap-2">
            <Type className="w-4 h-4 text-muted" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Font size
              </h3>
              <p className="text-xs text-muted">
                Adjust base reading size across tables and forms.
              </p>
            </div>
          </div>

          <div
            role="radiogroup"
            aria-label="Font size"
            className="grid grid-cols-3 gap-2 rounded-md bg-surface-2 p-1 border border-border"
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
                  className={`rounded-sm py-2 px-3 text-center transition-all min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    active
                      ? "bg-surface text-foreground border border-border shadow-sm font-semibold"
                      : "text-muted hover:text-foreground font-medium"
                  }`}
                >
                  <span className="block text-xs">{opt.label}</span>
                  <span className="block text-[11px] font-mono text-faint">
                    {opt.px}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      <div className="px-6 py-3.5 border-t border-border bg-surface-2/60 flex justify-end flex-shrink-0">
        <Button variant="primary" size="sm" onClick={onClose}>
          Done
        </Button>
      </div>
    </Dialog>
  );
}
