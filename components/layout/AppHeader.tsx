"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Settings } from "lucide-react";
import Logo from "@/components/brand/Logo";
import SettingsModal from "@/components/common/SettingsModal";
import ThemeToggle from "@/components/common/ThemeToggle";
import type { TabItem } from "@/components/layout/TabNav";
import { Button } from "@/components/ui/button";

interface AppHeaderProps {
  userDisplay: string;
  userEmail?: string;
  roleLabel?: "Admin" | "Employee" | "Buyer";
  tabs?: TabItem[];
  hideThemeToggle?: boolean;
  iconOnlySettings?: boolean;
}

function HeaderTabs({ tabs }: { tabs: TabItem[] }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTabParam = searchParams.get("tab");

  return (
    <nav
      aria-label="Portal navigation"
      className="flex-1 min-w-0 h-full flex items-center justify-start sm:justify-center overflow-x-auto no-scrollbar lg:justify-self-center"
    >
      <div className="flex items-center gap-1 h-full px-1">
        {tabs.map((tab) => {
          const isActive = tab.tabKey
            ? pathname === "/dashboard" &&
              (tab.tabKey === "all"
                ? !currentTabParam || currentTabParam === "all"
                : currentTabParam === tab.tabKey)
            : tab.matchPrefix
              ? pathname.startsWith(tab.matchPrefix)
              : pathname === tab.href;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={`h-full inline-flex items-center justify-center gap-1.5 whitespace-nowrap border-b-2 transition-all duration-300 ease-out origin-center active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                isActive
                  ? "px-5 text-[14.5px] font-semibold scale-[1.05] border-accent text-accent bg-accent-soft/50"
                  : "px-2.5 text-[13px] font-medium scale-100 border-transparent text-muted hover:text-foreground hover:px-3.5 hover:bg-surface-2/50 hover:border-border-strong"
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.badge === "number" && tab.badge > 0 && (
                <span
                  className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-bold font-mono tabular-nums transition-all duration-300 ease-out ${
                    isActive
                      ? "bg-accent text-accent-fg scale-105"
                      : "bg-accent-soft text-accent border border-accent/25"
                  }`}
                >
                  {tab.badge > 99 ? "99+" : tab.badge}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export default function AppHeader({
  userDisplay,
  userEmail,
  roleLabel,
  tabs,
  hideThemeToggle = false,
  iconOnlySettings = false,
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

  const hasInlineTabs = Array.isArray(tabs) && tabs.length > 0;

  return (
    <>
      <header className="sticky top-0 z-30 h-14 bg-surface/95 backdrop-blur-md border-b border-border">
        <div
          className={
            hasInlineTabs
              ? "w-full pl-[10px] pr-3 sm:pr-4 h-full flex items-center justify-between gap-3 lg:grid lg:grid-cols-[1fr_auto_1fr]"
              : "max-w-[1200px] mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-3"
          }
        >
          {/* Left: Logo + Role Badge */}
          <div className="flex items-center gap-2 flex-shrink-0 lg:justify-self-start">
            <Link
              href={homeHref}
              className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
            >
              <Logo variant="full" />
            </Link>
            {roleLabel && (
              <span className="hidden sm:inline-flex items-center rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent border border-border flex-shrink-0">
                {roleLabel}
              </span>
            )}
          </div>

          {/* Center: Inline Portal Navigation Tabs */}
          {hasInlineTabs && (
            <Suspense fallback={<div className="flex-1" />}>
              <HeaderTabs tabs={tabs} />
            </Suspense>
          )}

          {/* Right: Actions */}
          <div className="flex items-center gap-2 flex-shrink-0 lg:justify-self-end">
            {!hideThemeToggle && <ThemeToggle />}

            {iconOnlySettings ? (
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Open settings"
                title="Settings (Account, Themes & Font size)"
                className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-border bg-surface text-muted hover:text-foreground hover:bg-surface-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Settings className="w-4 h-4" />
              </button>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSettingsOpen(true)}
                aria-label="Open settings"
                title="Settings (Account, Themes & Font size)"
                className="h-8 px-2.5 text-xs"
              >
                <Settings className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Settings</span>
              </Button>
            )}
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
