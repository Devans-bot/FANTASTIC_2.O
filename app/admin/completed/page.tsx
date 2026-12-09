import { AlertCircle } from "lucide-react";
import AdminOrdersQueue from "@/components/admin/orders/AdminOrdersQueue";
import PageHeader from "@/components/layout/PageHeader";
import { fetchAdminOrders } from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminCompletedPage() {
  const supabase = await createClient();
  const { data: orders, error } = await fetchAdminOrders(supabase, "completed");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Completed"
        subtitle="View all completed buyer orders."
      />

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load completed orders: {error}</span>
        </div>
      ) : (
        <AdminOrdersQueue
          initialOrders={orders}
          emptyTitle="No completed orders yet"
          emptyDescription="Orders marked as completed will appear here."
        />
      )}
    </div>
  );
}
