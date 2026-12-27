import { redirect } from "next/navigation";
import { AlertCircle } from "lucide-react";
import BuyersLogTable from "@/components/admin/buyers/BuyersLogTable";
import PageHeader from "@/components/layout/PageHeader";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthContext } from "@/lib/supabase/auth";
import type { BuyerLogItem } from "@/types/db";

export const dynamic = "force-dynamic";

export default async function AdminBuyersLogPage() {
  const auth = await getAuthContext();
  if (!auth) {
    redirect("/login");
  }
  if (auth.role !== "admin") {
    redirect(auth.role === "employee" ? "/employee/orders" : "/dashboard");
  }

  let logs: BuyerLogItem[] = [];
  let migrationNeeded = false;
  let error: string | null = null;

  try {
    const adminSupabase = createAdminClient();
    const { data, error: fetchErr } = await adminSupabase
      .from("buyer_logs")
      .select(
        "id, buyer_id, buyer_name, buyer_email, event_type, order_id, asin, brand_name, product_name, order_amount, details, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(250);

    if (fetchErr) {
      if (
        fetchErr.code === "42P01" ||
        fetchErr.code === "PGRST205" ||
        fetchErr.message.toLowerCase().includes("buyer_logs")
      ) {
        migrationNeeded = true;
      } else {
        error = fetchErr.message;
      }
    } else {
      logs = (data ?? []).map((row: any) => ({
        ...row,
        order_amount:
          row.order_amount !== null && row.order_amount !== undefined
            ? Number(row.order_amount)
            : null,
      })) as BuyerLogItem[];
    }
  } catch (err) {
    error =
      err instanceof Error ? err.message : "Failed to load buyer logs.";
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Buyers Log"
        subtitle="Live activity stream of buyer signups, order submissions, Phase 1/2 approvals, and payouts."
      />

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load buyers log: {error}</span>
        </div>
      ) : (
        <BuyersLogTable
          initialLogs={logs}
          migrationNeeded={migrationNeeded}
        />
      )}
    </div>
  );
}
