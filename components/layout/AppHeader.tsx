"use client";

import { useState } from "react";
import Link from "next/link";
import { Settings } from "lucide-react";
import Logo from "@/components/brand/Logo";
import SettingsModal from "@/components/common/SettingsModal";
import ThemeToggle from "@/components/common/ThemeToggle";
import { Button } from "@/components/ui/button";

interface AppHeaderProps {
  userDisplay: string;
  userEmail?: string;
  roleLabel?: "Admin" | "Employee" | "Buyer";
}

export default function AppHeader({
  userDisplay,
  userEmail,
  roleLabel,
}: AppHeaderProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  const homeHref =
    roleLabel === "Admin"
      ? "/admin/orders"
      : roleLabel === "Employee"
        ? "/employee/orders"
        : roleLabel === "Buyer"
          ? "/dashboard"
          : "/";

  return (
    <>
      <header className="sticky top-0 z-30 h-16 bg-surface/90 backdrop-blur-md border-b border-border">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href={homeHref}
              className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
            >
              <Logo variant="full" />
            </Link>
            {roleLabel && (
              <span className="inline-flex items-center rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent border border-border flex-shrink-0">
                {roleLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
            <ThemeToggle />

            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings"
              title="Settings (Account, Themes & Font size)"
              className="h-9 px-3"
            >
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Settings</span>
            </Button>
          </div>
        </div>
      </header>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        userDisplay={userDisplay}
        userEmail={userEmail}
      />
    </>
  );
}
