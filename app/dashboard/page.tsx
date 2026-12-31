import { Suspense } from "react";
import Link from "next/link";
import { AlertCircle, Plus } from "lucide-react";
import OrderTabs from "@/components/buyer/OrderTabs";
import PageHeader from "@/components/layout/PageHeader";
import { buttonClasses } from "@/components/ui/button";
import { TableSkeleton } from "@/components/ui/data-table";
import { getMyOrders } from "@/lib/queries/buyer";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function BuyerDashboardPage() {
  const supabase = await createClient();
  const { data: orders, error } = await getMyOrders(supabase);

  return (
    <div className="space-y-8 sm:space-y-10">
      <PageHeader
        title="Orders"
        subtitle="Track your order submissions, complete Phase 2 details, and monitor payouts."
        actions={
          <Link
            href="/dashboard/orders/new"
            className={buttonClasses({
              variant: "primary",
              className: "w-full sm:w-auto",
            })}
          >
            <Plus className="w-4 h-4" />
            Create New Order
          </Link>
        }
      />

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg bg-danger-soft border border-danger/30 px-5 py-4 text-sm text-danger"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load your orders: {error}</span>
        </div>
      ) : (
        <Suspense fallback={<TableSkeleton rows={5} />}>
          <OrderTabs orders={orders} />
        </Suspense>
      )}
    </div>
  );
}
