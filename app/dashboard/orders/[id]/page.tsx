import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle2 } from "lucide-react";
import ReadOnlyOrderView from "@/components/buyer/ReadOnlyOrderView";
import StatusBadge from "@/components/common/StatusBadge";
import { AsinPill } from "@/components/ui/data-table";
import { formatDate } from "@/lib/format";
import { getMyOrder } from "@/lib/queries/buyer";
import { createClient } from "@/lib/supabase/server";
import type { OrderStatus } from "@/types/db";

export const dynamic = "force-dynamic";

function getStatusVariant(status: OrderStatus, isPaid?: boolean) {
  if (isPaid || status === "completed") return "success" as const;
  if (status === "approved") return "info" as const;
  if (status === "rejected") return "destructive" as const;
  return "warning" as const;
}

function getStatusLabel(
  status: OrderStatus,
  rejectedPhase?: 1 | 2 | null,
  isPaid?: boolean
) {
  if (isPaid) return "Paid";
  if (status === "approved") return "Approved Phase 1";
  if (status === "completed") return "Completed";
  if (status === "rejected") {
    return rejectedPhase === 2
      ? "Phase 2 Rejected"
      : rejectedPhase === 1
        ? "Phase 1 Rejected"
        : "Rejected";
  }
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
          className="inline-flex items-center text-sm font-medium text-accent hover:text-accent-hover"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
        </Link>
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger"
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
          className="inline-flex items-center text-sm font-medium text-accent hover:text-accent-hover"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
        </Link>
      </div>

      <div className="bg-surface rounded-lg border border-border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-muted">
            ASIN Order
          </p>
          <div>
            <AsinPill asin={order.asin} />
          </div>
          <p className="text-sm text-muted">
            <span className="font-bold text-foreground">
              {order.brand_name}
            </span>{" "}
            · {order.product_wanted_name}
          </p>
        </div>

        <StatusBadge
          label={getStatusLabel(order.status, order.rejected_phase, order.is_paid)}
          variant={getStatusVariant(order.status, order.is_paid)}
        />
      </div>

      {order.is_paid && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-4 text-sm text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2 className="w-5 h-5 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-semibold">Payment Completed — Marked as Paid</p>
            {order.paid_at && (
              <p className="text-xs opacity-90 mt-0.5">
                Paid on {formatDate(order.paid_at)}
              </p>
            )}
          </div>
        </div>
      )}

      {order.status === "rejected" && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg bg-danger-soft border border-danger/30 p-4 text-sm text-danger"
        >
          <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
          <div className="space-y-1">
            <p className="font-semibold">
              This order was rejected
              {order.rejected_phase
                ? ` during Phase ${order.rejected_phase} review`
                : ""}
              .
            </p>
            {order.rejection_note && (
              <p className="text-danger/90 whitespace-pre-wrap">
                <span className="font-semibold">Note from reviewer: </span>
                {order.rejection_note}
              </p>
            )}
          </div>
        </div>
      )}

      <ReadOnlyOrderView order={order} />
    </div>
  );
}
