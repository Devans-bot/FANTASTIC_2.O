import { redirect } from "next/navigation";
import AppHeader from "@/components/layout/AppHeader";
import { createClient } from "@/lib/supabase/server";

export default async function BuyerDashboardLayout({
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

  if (profile?.role === "admin") {
    redirect("/admin/orders");
  }

  const userDisplay =
    profile?.full_name?.trim() || profile?.email || user.email || "Buyer";
  const userEmail = profile?.email || user.email || "";

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader
        userDisplay={userDisplay}
        userEmail={userEmail}
        roleLabel="Buyer"
      />
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-4 sm:py-6">
        {children}
      </main>
    </div>
  );
}
