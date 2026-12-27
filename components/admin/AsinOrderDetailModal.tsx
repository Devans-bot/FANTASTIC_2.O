"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Loader2, Mail, User, X } from "lucide-react";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { AsinPill, ProgressBar } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { formatDate, formatINR } from "@/lib/format";
import { fetchOrdersByAsinOrderId } from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/client";
import type {
  AdminOrderItem,
  AsinOrderWithRelations,
  OrderStatus,
} from "@/types/db";

interface AsinOrderDetailModalProps {
  asinOrder: AsinOrderWithRelations | null;
  onClose: () => void;
  hideBuyerContact?: boolean;
}

function getOrderStatusBadge(sub: AdminOrderItem) {
  if (sub.is_paid) {
    return <StatusBadge label="Paid" variant="success" />;
  }
  if (sub.status === "rejected") {
    const label =
      sub.rejected_phase === 2
        ? "Phase 2 Rejected"
        : sub.rejected_phase === 1
          ? "Phase 1 Rejected"
          : "Rejected";
    return <StatusBadge label={label} variant="destructive" />;
  }
  if (sub.status === "completed") {
    return <StatusBadge label="Completed" variant="success" />;
  }
  if (sub.status === "approved") {
    return <StatusBadge label="Approved Phase 1" variant="info" />;
  }
  return <StatusBadge label="Pending" variant="warning" />;
}

export default function AsinOrderDetailModal({
  asinOrder,
  onClose,
  hideBuyerContact = false,
}: AsinOrderDetailModalProps) {
  const supabase = createClient();
  const [submissions, setSubmissions] = useState<AdminOrderItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!asinOrder) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setSubmissions([]);

    async function load() {
      if (!asinOrder) return;
      const { data, error: err } = await fetchOrdersByAsinOrderId(
        supabase,
        asinOrder.id,
        { includeBuyerContact: !hideBuyerContact }
      );
      if (cancelled) return;
      if (err) {
        setError(err);
      } else {
        setSubmissions(data);
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [asinOrder, supabase, hideBuyerContact]);

  if (!asinOrder) return null;

  const brandName = asinOrder.products?.brands?.name ?? "Unknown Brand";
  const productName = asinOrder.products?.name ?? "Unknown Product";
  const isFull = asinOrder.submission_count >= asinOrder.submission_limit;
  const isHidden =
    asinOrder.is_hidden ||
    Boolean(asinOrder.products?.is_hidden) ||
    Boolean(asinOrder.products?.brands?.is_hidden);

  return (
    <Dialog
      open={Boolean(asinOrder)}
      onClose={onClose}
      labelledBy="asin-detail-title"
      className="max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-border flex-shrink-0">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 id="asin-detail-title" className="inline-flex items-center">
              <AsinPill asin={asinOrder.asin} />
            </h2>
            {isHidden && <StatusBadge label="Hidden" variant="neutral" />}
            {isFull ? (
              <StatusBadge label="Submission Full" variant="destructive" />
            ) : (
              <StatusBadge label="Open" variant="success" />
            )}
          </div>
          <p className="text-sm text-muted truncate">
            <span className="font-bold text-foreground">{brandName}</span> ·{" "}
            {productName}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="text-muted hover:text-foreground p-1.5 rounded-sm hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Body */}
      <div className="p-6 space-y-6 overflow-y-auto flex-1">
        {/* Summary Grid */}
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-lg border border-border bg-surface-2/50 p-4 text-sm">
          <div>
            <dt className="text-xs text-muted">Brand</dt>
            <dd className="font-bold text-foreground mt-0.5 truncate">
              {brandName}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Product</dt>
            <dd className="font-medium text-foreground mt-0.5 truncate">
              {productName}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Submissions</dt>
            <dd className="mt-1">
              <ProgressBar
                used={asinOrder.submission_count}
                limit={asinOrder.submission_limit}
              />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Date Added</dt>
            <dd className="font-medium text-foreground mt-0.5">
              {formatDate(asinOrder.created_at)}
            </dd>
          </div>
        </dl>

        {/* Buyer Submissions */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">
              Buyers Who Filled This Order ({submissions.length})
            </h3>
          </div>

          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted py-6 justify-center">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading buyer submissions...
            </div>
          ) : error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>Failed to load submissions: {error}</span>
            </div>
          ) : submissions.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted">
              No buyers have submitted this ASIN order yet.
            </div>
          ) : (
            <div className="rounded-lg border border-border overflow-hidden">
              {/* Mobile Cards */}
              <div className="sm:hidden divide-y divide-border">
                {submissions.map((sub) => (
                  <div key={sub.id} className="p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground inline-flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-muted flex-shrink-0" />
                          <span className="truncate">
                            {sub.buyer_name || sub.profile_name || "Buyer"}
                          </span>
                        </p>
                        {!hideBuyerContact && (
                          <p className="text-xs text-muted inline-flex items-center gap-1.5 mt-0.5 break-all">
                            <Mail className="w-3 h-3 text-faint flex-shrink-0" />
                            <span>{sub.buyer_email || "No email"}</span>
                          </p>
                        )}
                      </div>
                      {getOrderStatusBadge(sub)}
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted pt-1 border-t border-border">
                      <span>Submitted {formatDate(sub.submitted_at)}</span>
                      <span className="font-mono font-semibold text-foreground">
                        {formatINR(sub.order_amount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="min-w-full divide-y divide-border">
                  <thead className="bg-surface-2">
                    <tr>
                      <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.04em] text-muted">
                        Buyer
                      </th>
                      {!hideBuyerContact && (
                        <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.04em] text-muted">
                          Email
                        </th>
                      )}
                      <th className="px-4 py-2.5 text-right text-[11px] font-bold uppercase tracking-[0.04em] text-muted">
                        Amount
                      </th>
                      <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.04em] text-muted">
                        Status
                      </th>
                      <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.04em] text-muted">
                        Submitted
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border bg-surface">
                    {submissions.map((sub) => (
                      <tr key={sub.id} className="hover:bg-surface-2/60">
                        <td className="px-4 py-3 text-sm">
                          <p className="font-semibold text-foreground">
                            {sub.buyer_name || sub.profile_name || "Buyer"}
                          </p>
                        </td>
                        {!hideBuyerContact && (
                          <td className="px-4 py-3 text-xs text-muted break-all">
                            {sub.buyer_email || "—"}
                          </td>
                        )}
                        <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-mono font-semibold text-foreground">
                          {formatINR(sub.order_amount)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {getOrderStatusBadge(sub)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-xs text-muted">
                          {formatDate(sub.submitted_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Footer */}
      <div className="px-6 py-3.5 border-t border-border bg-surface-2/50 flex justify-end flex-shrink-0">
        <Button variant="secondary" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>
    </Dialog>
  );
}
