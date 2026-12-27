import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/types/db";

export interface AuthContext {
  userId: string;
  email: string;
  fullName: string | null;
  role: UserRole;
  userDisplay: string;
}

/**
 * Per-request cached auth + profile lookup so layout.tsx and page.tsx
 * share a single Supabase round-trip instead of repeating getUser() + profiles.
 */
export const getAuthContext = cache(async (): Promise<AuthContext | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email, role")
    .eq("id", user.id)
    .maybeSingle();

  const role: UserRole =
    profile?.role === "admin"
      ? "admin"
      : profile?.role === "employee"
        ? "employee"
        : "buyer";
  const email = profile?.email || user.email || "";
  const fullName = profile?.full_name?.trim() || null;
  const fallbackLabel =
    role === "admin" ? "Admin" : role === "employee" ? "Employee" : "Buyer";
  const userDisplay = fullName || email || fallbackLabel;

  return {
    userId: user.id,
    email,
    fullName,
    role,
    userDisplay,
  };
});
