"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface TabItem {
  label: string;
  href: string;
  matchPrefix?: string;
  badge?: number;
}

interface TabNavProps {
  tabs: TabItem[];
}

export default function TabNav({ tabs }: TabNavProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin navigation"
      className="bg-surface border-b border-border"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-2">
          {tabs.map((tab) => {
            const isActive = tab.matchPrefix
              ? pathname.startsWith(tab.matchPrefix)
              : pathname === tab.href;

            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex items-center gap-2 whitespace-nowrap px-4 py-2.5 rounded-t-md border-b-2 text-[15px] font-semibold transition-all duration-150 ${
                  isActive
                    ? "bg-surface-2 border-accent text-accent"
                    : "border-transparent text-muted hover:text-foreground hover:bg-surface-2/60"
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.badge === "number" && tab.badge > 0 && (
                  <span
                    className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold font-mono tabular-nums ${
                      isActive
                        ? "bg-accent text-white"
                        : "bg-accent-soft text-accent border border-accent/30"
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
