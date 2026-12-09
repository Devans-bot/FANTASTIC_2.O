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
      className="bg-white border-b border-gray-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex space-x-6 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const isActive = tab.matchPrefix
              ? pathname.startsWith(tab.matchPrefix)
              : pathname === tab.href;

            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={`whitespace-nowrap py-3.5 px-1 border-b-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "border-indigo-600 text-indigo-600"
                    : "border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300"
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
