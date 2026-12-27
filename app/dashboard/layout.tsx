import { redirect } from "next/navigation";
import BuyerRealtimeSync from "@/components/buyer/BuyerRealtimeSync";
import AppHeader from "@/components/layout/AppHeader";
import { getAuthContext } from "@/lib/supabase/auth";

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

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader
        userDisplay={auth.userDisplay}
        userEmail={auth.email}
        roleLabel="Buyer"
      />
      <BuyerRealtimeSync userId={auth.userId} />
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-4 sm:py-6">
        {children}
      </main>
    </div>
  );
}
