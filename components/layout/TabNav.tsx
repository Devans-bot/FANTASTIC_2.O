"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface TabItem {
  label: string;
  href: string;
  matchPrefix?: string;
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
                className={`whitespace-nowrap px-4 py-2.5 rounded-t-md border-b-2 text-[15px] font-semibold transition-all duration-150 ${
                  isActive
                    ? "bg-surface-2 border-accent text-accent"
                    : "border-transparent text-muted hover:text-foreground hover:bg-surface-2/60"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
