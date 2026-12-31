import { redirect } from "next/navigation";
import AdminRealtimeSync from "@/components/admin/orders/AdminRealtimeSync";
import AppHeader from "@/components/layout/AppHeader";
import type { TabItem } from "@/components/layout/TabNav";
import { fetchPendingReviewCount } from "@/lib/queries/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthContext } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

const EMPLOYEE_TABS: TabItem[] = [
  {
    label: "All Orders",
    href: "/employee/orders",
    matchPrefix: "/employee/orders",
  },
  {
    label: "Review Orders",
    href: "/employee/review",
    matchPrefix: "/employee/review",
  },
  {
    label: "Closed Orders",
    href: "/employee/submissions",
    matchPrefix: "/employee/submissions",
  },
  {
    label: "Status",
    href: "/employee/status",
    matchPrefix: "/employee/status",
  },
  {
    label: "Managers",
    href: "/employee/managers",
    matchPrefix: "/employee/managers",
  },
];

async function touchEmployeeLastActive(userId: string) {
  try {
    const adminSupabase = createAdminClient();
    const { data } = await adminSupabase.auth.admin.getUserById(userId);
    const meta = (data?.user?.user_metadata ?? {}) as Record<string, unknown>;
    const hasJoinedAt = typeof meta.joined_at === "string";
    const prev =
      typeof meta.last_active_at === "string"
        ? Date.parse(meta.last_active_at)
        : 0;
    // Throttle updates to once every 2 minutes (unless joined_at isn't recorded yet)
    if (hasJoinedAt && Date.now() - prev < 2 * 60 * 1000) return;

    const nowIso = new Date().toISOString();
    await adminSupabase.auth.admin.updateUserById(userId, {
      user_metadata: {
        ...meta,
        joined_at: hasJoinedAt
          ? meta.joined_at
          : data?.user?.last_sign_in_at ?? nowIso,
        last_active_at: nowIso,
      },
    });
  } catch {
    // Non-blocking activity touch
  }
}

export default async function EmployeeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await getAuthContext();

  if (!auth) {
    redirect("/login");
  }

  if (auth.role === "admin") {
    redirect("/admin/orders");
  }

  if (auth.role !== "employee") {
    redirect("/dashboard");
  }

  // Record that employee joined & is active on the employee portal
  void touchEmployeeLastActive(auth.userId);

  const supabase = await createClient();
  const reviewCount = await fetchPendingReviewCount(supabase);

  const employeeTabs = EMPLOYEE_TABS.map((tab) =>
    tab.href === "/employee/review" ? { ...tab, badge: reviewCount } : tab
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader
        userDisplay={auth.userDisplay}
        userEmail={auth.email}
        roleLabel="Employee"
        tabs={employeeTabs}
        hideThemeToggle
        iconOnlySettings
      />
      <AdminRealtimeSync />
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {children}
      </main>
    </div>
  );
}
