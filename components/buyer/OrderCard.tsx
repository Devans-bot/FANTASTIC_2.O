import Link from "next/link";
import { AlertCircle, ArrowRight } from "lucide-react";
import StatusBadge from "@/components/common/StatusBadge";
import { AsinPill } from "@/components/ui/data-table";
import { formatDate, formatINR } from "@/lib/format";
import type { BuyerOrderSummary, OrderStatus } from "@/types/db";

interface OrderCardProps {
  order: BuyerOrderSummary;
}

function getStatusVariant(order: BuyerOrderSummary) {
  if (order.is_paid || order.status === "completed") return "success" as const;
  if (order.status === "approved") return "info" as const;
  if (order.status === "rejected") return "destructive" as const;
  return "warning" as const;
}

function getStatusLabel(order: BuyerOrderSummary) {
  if (order.is_paid) return "Paid";
  if (order.status === "approved") return "Approved Phase 1";
  if (order.status === "completed") return "Completed";
  if (order.status === "rejected") {
    return order.rejected_phase === 2
      ? "Phase 2 Rejected"
      : order.rejected_phase === 1
        ? "Phase 1 Rejected"
        : "Rejected";
  }
  return "Pending";
}

export default function OrderCard({ order }: OrderCardProps) {
  return (
    <Link
      href={`/dashboard/orders/${order.id}`}
      className="block bg-surface rounded-lg border border-border hover:border-border-strong hover:-translate-y-[1px] transition-all duration-150 p-5 space-y-3.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-muted">
            ASIN
          </p>
          <AsinPill asin={order.asin} />
        </div>
        <StatusBadge
          label={getStatusLabel(order)}
          variant={getStatusVariant(order)}
        />
      </div>

      <dl className="grid grid-cols-1 gap-1.5 text-sm border-t border-border pt-3">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted">Brand</dt>
          <dd className="font-bold text-foreground truncate">
            {order.brand_name}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted">Product Wanted</dt>
          <dd className="font-medium text-foreground truncate">
            {order.product_wanted_name}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted">Order Amount</dt>
          <dd className="font-semibold font-mono tabular-nums text-foreground">
            {formatINR(order.order_amount)}
          </dd>
        </div>
      </dl>

      {order.status === "rejected" && order.rejection_note && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-3 py-2 text-xs text-danger"
        >
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
          <div className="min-w-0">
            <span className="font-semibold">Rejection Note: </span>
            <span className="break-words">{order.rejection_note}</span>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-muted pt-2.5 border-t border-border">
        <span>Submitted {formatDate(order.submitted_at)}</span>
        <span className="inline-flex items-center text-accent font-semibold">
          View details <ArrowRight className="w-3.5 h-3.5 ml-1" />
        </span>
      </div>
    </Link>
  );
}
