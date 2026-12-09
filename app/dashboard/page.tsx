import { Suspense } from "react";
import Link from "next/link";
import { AlertCircle, Plus } from "lucide-react";
import BuyerRealtimeSync from "@/components/buyer/BuyerRealtimeSync";
import MessageBox from "@/components/buyer/MessageBox";
import OrderTabs from "@/components/buyer/OrderTabs";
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

      <MessageBox orders={orders} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            My Orders
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Track your ASIN order submissions and status.
          </p>
        </div>

        <Link
          href="/dashboard/orders/new"
          className="w-full sm:w-auto inline-flex items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Create New Order
        </Link>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load your orders: {error}</span>
        </div>
      ) : (
        <Suspense
          fallback={
            <div className="bg-white rounded-lg border border-gray-200 p-8 text-center text-sm text-gray-500">
              Loading orders...
            </div>
          }
        >
          <OrderTabs orders={orders} />
        </Suspense>
      )}
    </div>
  );
}
