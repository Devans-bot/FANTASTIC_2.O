import { redirect } from "next/navigation";
import AdminRealtimeSync from "@/components/admin/orders/AdminRealtimeSync";
import AppHeader from "@/components/layout/AppHeader";
import TabNav, { type TabItem } from "@/components/layout/TabNav";
import { createClient } from "@/lib/supabase/server";

const ADMIN_TABS: TabItem[] = [
  {
    label: "All Orders",
    href: "/admin/orders",
    matchPrefix: "/admin/orders",
  },
  {
    label: "Review Orders",
    href: "/admin/review",
    matchPrefix: "/admin/review",
  },
  {
    label: "Completed",
    href: "/admin/completed",
    matchPrefix: "/admin/completed",
  },
  {
    label: "Phase 2 Reviews",
    href: "/admin/submissions",
    matchPrefix: "/admin/submissions",
  },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin") {
    redirect("/dashboard");
  }

  const userDisplay =
    profile?.full_name?.trim() || profile?.email || user.email || "Admin";

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <AppHeader
        title="Fantastic_2.O"
        userDisplay={userDisplay}
        roleLabel="Admin"
      />
      <TabNav tabs={ADMIN_TABS} />
      <AdminRealtimeSync />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
