import Link from "next/link";
import { ArrowRight } from "lucide-react";
import StatusBadge from "@/components/common/StatusBadge";
import { formatDate, formatINR } from "@/lib/format";
import type { BuyerOrderSummary, OrderStatus } from "@/types/db";

interface OrderCardProps {
  order: BuyerOrderSummary;
}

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

export default function OrderCard({ order }: OrderCardProps) {
  return (
    <Link
      href={`/dashboard/orders/${order.id}`}
      className="block bg-white rounded-lg border border-gray-200 shadow-sm hover:border-indigo-300 hover:shadow transition-all p-5 space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
            ASIN
          </p>
          <h3 className="text-base font-bold font-mono text-gray-900 truncate">
            {order.asin}
          </h3>
        </div>
        <StatusBadge
          label={getStatusLabel(order.status)}
          variant={getStatusVariant(order.status)}
        />
      </div>

      <dl className="grid grid-cols-1 gap-1.5 text-sm border-t border-gray-100 pt-3">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-gray-500">Brand</dt>
          <dd className="font-medium text-gray-900 truncate">
            {order.brand_name}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-gray-500">Product Wanted</dt>
          <dd className="font-medium text-gray-900 truncate">
            {order.product_wanted_name}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-gray-500">Order Amount</dt>
          <dd className="font-semibold text-gray-900">
            {formatINR(order.order_amount)}
          </dd>
        </div>
      </dl>

      <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t border-gray-100">
        <span>Submitted {formatDate(order.submitted_at)}</span>
        <span className="inline-flex items-center text-indigo-600 font-medium">
          View details <ArrowRight className="w-3.5 h-3.5 ml-1" />
        </span>
      </div>
    </Link>
  );
}
