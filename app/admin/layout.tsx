import { redirect } from "next/navigation";
import AdminRealtimeSync from "@/components/admin/orders/AdminRealtimeSync";
import AppHeader from "@/components/layout/AppHeader";
import TabNav, { type TabItem } from "@/components/layout/TabNav";
import { getAuthContext } from "@/lib/supabase/auth";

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
    label: "Submissions",
    href: "/admin/submissions",
    matchPrefix: "/admin/submissions",
  },
  {
    label: "Completed",
    href: "/admin/completed",
    matchPrefix: "/admin/completed",
  },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await getAuthContext();

  if (!auth) {
    redirect("/login");
  }

  if (auth.role !== "admin") {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader
        userDisplay={auth.userDisplay}
        userEmail={auth.email}
        roleLabel="Admin"
      />
      <TabNav tabs={ADMIN_TABS} />
      <AdminRealtimeSync />
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-4 sm:py-6">
        {children}
      </main>
    </div>
  );
}
