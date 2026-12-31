import Link from "next/link";
import { AlertCircle, ArrowRight } from "lucide-react";
import StatusBadge from "@/components/common/StatusBadge";
import { Card } from "@/components/ui/card";
import { AsinPill } from "@/components/ui/data-table";
import { formatDate, formatINR } from "@/lib/format";
import type { BuyerOrderSummary } from "@/types/db";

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
      className="block rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Card className="p-6 space-y-4 hover:border-border-strong transition-colors">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <AsinPill asin={order.asin} />
            <p className="text-sm font-semibold text-foreground truncate">
              {order.brand_name}
            </p>
            <p className="text-xs text-muted truncate">
              {order.product_wanted_name}
            </p>
          </div>
          <StatusBadge
            label={getStatusLabel(order)}
            variant={getStatusVariant(order)}
          />
        </div>

        {order.status === "rejected" && order.rejection_note && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-3.5 py-2.5 text-xs text-danger"
          >
            <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
            <div className="min-w-0">
              <span className="font-semibold">Rejection Note: </span>
              <span className="break-words">{order.rejection_note}</span>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-border">
          <div>
            <p className="text-sm font-semibold font-mono tabular-nums text-foreground">
              {formatINR(order.order_amount)}
            </p>
            <p className="text-xs text-muted mt-0.5">
              {formatDate(order.submitted_at)}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent">
            {order.status === "approved" && !order.phase2_submitted_at
              ? "Submit Phase 2"
              : "View details"}
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </Card>
    </Link>
  );
}
