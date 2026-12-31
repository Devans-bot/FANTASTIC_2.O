"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface TabItem {
  label: string;
  href: string;
  matchPrefix?: string;
  tabKey?: string;
  badge?: number;
}

interface TabNavProps {
  tabs: TabItem[];
}

export default function TabNav({ tabs }: TabNavProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Portal navigation"
      className="sticky top-14 z-20 bg-surface/95 backdrop-blur-md border-b border-border"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar -mb-px">
          {tabs.map((tab) => {
            const isActive = tab.matchPrefix
              ? pathname.startsWith(tab.matchPrefix)
              : pathname === tab.href;

            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex items-center gap-2 whitespace-nowrap px-3.5 py-3 border-b-2 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-t-sm ${
                  isActive
                    ? "border-accent text-accent font-semibold"
                    : "border-transparent text-muted font-medium hover:text-foreground hover:border-border-strong"
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.badge === "number" && tab.badge > 0 && (
                  <span
                    className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold font-mono tabular-nums ${
                      isActive
                        ? "bg-accent text-accent-fg"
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
      </div>
    </nav>
  );
}
