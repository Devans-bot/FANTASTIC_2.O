import { Suspense } from "react";
import Link from "next/link";
import { AlertCircle, Plus } from "lucide-react";
import BuyerRealtimeSync from "@/components/buyer/BuyerRealtimeSync";
import MessageBox from "@/components/buyer/MessageBox";
import OrderTabs from "@/components/buyer/OrderTabs";
import PageHeader from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { TableSkeleton } from "@/components/ui/data-table";
import { getMyOrders } from "@/lib/queries/buyer";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function BuyerDashboardPage() {
  const supabase = await createClient();
  const [
    {
      data: { user },
    },
    { data: orders, error },
  ] = await Promise.all([supabase.auth.getUser(), getMyOrders(supabase)]);

  return (
    <div className="space-y-6">
      {user && <BuyerRealtimeSync userId={user.id} />}

      <PageHeader
        title="Your orders"
        subtitle="Track your ASIN order submissions and status."
        actions={
          <Link href="/dashboard/orders/new" className="w-full sm:w-auto">
            <Button variant="primary" className="w-full sm:w-auto">
              <Plus className="w-4 h-4" />
              Create New Order
            </Button>
          </Link>
        }
      />

      <MessageBox orders={orders} />

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load your orders: {error}</span>
        </div>
      ) : (
        <Suspense fallback={<TableSkeleton rows={4} />}>
          <OrderTabs orders={orders} />
        </Suspense>
      )}
    </div>
  );
}
