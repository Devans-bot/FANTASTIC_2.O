import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import ReadOnlyOrderView from "@/components/buyer/ReadOnlyOrderView";
import StatusBadge from "@/components/common/StatusBadge";
import { getMyOrder } from "@/lib/queries/buyer";
import { createClient } from "@/lib/supabase/server";
import type { OrderStatus } from "@/types/db";

export const dynamic = "force-dynamic";

function getStatusVariant(status: OrderStatus) {
  if (status === "completed") return "success" as const;
  if (status === "approved") return "default" as const;
  return "warning" as const;
}

function getStatusLabel(status: OrderStatus) {
  if (status === "approved") return "Approved Phase 1";
  if (status === "completed") return "Completed";
  return "Pending";
}

export default async function BuyerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: order, error } = await getMyOrder(supabase, id);

  if (error) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
        </Link>
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load order: {error}</span>
        </div>
      </div>
    );
  }

  if (!order) {
    notFound();
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
        </Link>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
            ASIN Order
          </p>
          <h1 className="text-xl sm:text-2xl font-bold font-mono text-gray-900">
            {order.asin}
          </h1>
          <p className="text-sm text-gray-600 mt-0.5">
            {order.brand_name} · {order.product_wanted_name}
          </p>
        </div>

        <StatusBadge
          label={getStatusLabel(order.status)}
          variant={getStatusVariant(order.status)}
        />
      </div>

      <ReadOnlyOrderView order={order} />
    </div>
  );
}
