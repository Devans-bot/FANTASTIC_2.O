import { AlertCircle } from "lucide-react";
import AdminOrdersQueue from "@/components/admin/orders/AdminOrdersQueue";
import { fetchAdminOrders } from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminReviewPage() {
  const supabase = await createClient();
  const { data: orders, error } = await fetchAdminOrders(supabase, "pending");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
          Review Orders
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Inspect pending Phase 1 submissions and approve or reject them.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load pending orders: {error}</span>
        </div>
      ) : (
        <AdminOrdersQueue
          initialOrders={orders}
          emptyTitle="No pending orders to review"
          emptyDescription="New buyer Phase 1 submissions awaiting approval will appear here."
          removeOnApprove
        />
      )}
    </div>
  );
}
