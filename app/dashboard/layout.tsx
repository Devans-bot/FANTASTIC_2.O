import { redirect } from "next/navigation";
import BuyerRealtimeSync from "@/components/buyer/BuyerRealtimeSync";
import AppHeader from "@/components/layout/AppHeader";
import type { TabItem } from "@/components/layout/TabNav";
import { getMyOrders } from "@/lib/queries/buyer";
import { getAuthContext } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

export default async function BuyerDashboardLayout({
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

  if (auth.role === "employee") {
    redirect("/employee/orders");
  }

  const supabase = await createClient();
  const { data: orders } = await getMyOrders(supabase);

  const buyerTabs: TabItem[] = [
    {
      label: "All Orders",
      href: "/dashboard",
      tabKey: "all",
      badge: orders.length,
    },
    {
      label: "Pending",
      href: "/dashboard?tab=pending",
      tabKey: "pending",
      badge: orders.filter((o) => o.status === "pending").length,
    },
    {
      label: "Approved Phase 1",
      href: "/dashboard?tab=approved",
      tabKey: "approved",
      badge: orders.filter((o) => o.status === "approved").length,
    },
    {
      label: "Completed",
      href: "/dashboard?tab=completed",
      tabKey: "completed",
      badge: orders.filter((o) => o.status === "completed" && !o.is_paid).length,
    },
    {
      label: "Paid",
      href: "/dashboard?tab=paid",
      tabKey: "paid",
      badge: orders.filter((o) => Boolean(o.is_paid)).length,
    },
    {
      label: "Rejected",
      href: "/dashboard?tab=rejected",
      tabKey: "rejected",
      badge: orders.filter((o) => o.status === "rejected").length,
    },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader
        userDisplay={auth.userDisplay}
        userEmail={auth.email}
        roleLabel="Buyer"
        tabs={buyerTabs}
        hideThemeToggle
        iconOnlySettings
      />
      <BuyerRealtimeSync userId={auth.userId} />
      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {children}
      </main>
    </div>
  );
}
