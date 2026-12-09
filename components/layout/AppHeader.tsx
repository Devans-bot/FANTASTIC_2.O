"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface AppHeaderProps {
  title?: string;
  userDisplay: string;
  roleLabel?: "Admin" | "Buyer";
}

export default function AppHeader({
  title = "Fantastic_2.O",
  userDisplay,
  roleLabel,
}: AppHeaderProps) {
  const router = useRouter();
  const supabase = createClient();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const homeHref =
    roleLabel === "Admin"
      ? "/admin/orders"
      : roleLabel === "Buyer"
      ? "/dashboard"
      : "/";

  return (
    <header className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href={homeHref}
            className="font-bold text-lg sm:text-xl text-indigo-600 hover:text-indigo-700 truncate"
          >
            {title}
          </Link>
          {roleLabel && (
            <span className="hidden sm:inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 border border-indigo-200">
              {roleLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 min-w-0">
          <span
            className="text-xs sm:text-sm text-gray-600 truncate max-w-[140px] sm:max-w-xs"
            title={userDisplay}
          >
            {userDisplay}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center px-3 py-1.5 rounded-md border border-gray-300 bg-white text-xs sm:text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 disabled:opacity-50 flex-shrink-0"
          >
            <LogOut className="w-4 h-4 mr-1.5" />
            {loggingOut ? "Signing out..." : "Logout"}
          </button>
        </div>
      </div>
    </header>
  );
}
