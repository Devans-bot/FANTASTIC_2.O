"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Maximize2,
  Trash2,
  X,
} from "lucide-react";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { AsinPill } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { formatDate, formatINR } from "@/lib/format";
import {
  approvePhase1Order,
  completeOrder,
  getAdminOrderScreenshotUrl,
  rejectAndDeleteOrder,
} from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/client";
import type { AdminOrderItem, OrderStatus } from "@/types/db";

interface OrderReviewModalProps {
  order: AdminOrderItem | null;
  onClose: () => void;
  onApproved: (orderId: string, approvedAt: string) => void;
  onCompleted: (orderId: string, completedAt: string) => void;
  onRejected: (orderId: string) => void;
}

function getStatusBadge(status: OrderStatus) {
  if (status === "completed") {
    return <StatusBadge label="Completed" variant="success" />;
  }
  if (status === "approved") {
    return <StatusBadge label="Approved Phase 1" variant="info" />;
  }
  return <StatusBadge label="Pending" variant="warning" />;
}

export default function OrderReviewModal({
  order,
  onClose,
  onApproved,
  onCompleted,
  onRejected,
}: OrderReviewModalProps) {
  const supabase = createClient();
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [phase2Urls, setPhase2Urls] = useState<{
    delivered: string | null;
    liveReview: string | null;
    sellerFeedback: string | null;
  }>({ delivered: null, liveReview: null, sellerFeedback: null });
  const [loadingImage, setLoadingImage] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmReject, setConfirmReject] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [zoomUrl, setZoomUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!order) return;
    let cancelled = false;
    setSignedUrl(null);
    setPhase2Urls({ delivered: null, liveReview: null, sellerFeedback: null });
    setConfirmReject(false);
    setError(null);
    setZoomUrl(null);

    async function loadUrls() {
      if (!order) return;
      setLoadingImage(true);
      const [s1Url, delUrl, revUrl, fbUrl] = await Promise.all([
        order.order_id_screenshot_path
          ? getAdminOrderScreenshotUrl(supabase, order.order_id_screenshot_path)
          : Promise.resolve(null),
        order.delivered_screenshot_path
          ? getAdminOrderScreenshotUrl(
              supabase,
              order.delivered_screenshot_path
            )
          : Promise.resolve(null),
        order.live_review_screenshot_path
          ? getAdminOrderScreenshotUrl(
              supabase,
              order.live_review_screenshot_path
            )
          : Promise.resolve(null),
        order.seller_feedback_screenshot_path
          ? getAdminOrderScreenshotUrl(
              supabase,
              order.seller_feedback_screenshot_path
            )
          : Promise.resolve(null),
      ]);
      if (!cancelled) {
        setSignedUrl(s1Url);
        setPhase2Urls({
          delivered: delUrl,
          liveReview: revUrl,
          sellerFeedback: fbUrl,
        });
        setLoadingImage(false);
      }
    }

    loadUrls();
    return () => {
      cancelled = true;
    };
  }, [order, supabase]);

  if (!order) return null;

  const handleApprove = async () => {
    setBusy(true);
    setError(null);
    const { approvedAt, error: err } = await approvePhase1Order(
      supabase,
      order.id
    );
    setBusy(false);
    if (err || !approvedAt) {
      setError(err ?? "Failed to approve order.");
      return;
    }
    onApproved(order.id, approvedAt);
  };

  const handleComplete = async () => {
    setBusy(true);
    setError(null);
    const { completedAt, error: err } = await completeOrder(supabase, order.id);
    setBusy(false);
    if (err || !completedAt) {
      setError(err ?? "Failed to mark order completed.");
      return;
    }
    onCompleted(order.id, completedAt);
  };

  const handleReject = async () => {
    setBusy(true);
    setError(null);
    const { error: err } = await rejectAndDeleteOrder(
      supabase,
      order.id,
      order.order_id_screenshot_path
    );
    setBusy(false);
    if (err) {
      setError(err);
      return;
    }
    onRejected(order.id);
  };

  return (
    <>
      <Dialog
        open={Boolean(order)}
        onClose={onClose}
        disableEscape={busy || Boolean(zoomUrl)}
        labelledBy="review-order-title"
        className="max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-border">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 id="review-order-title" className="inline-flex items-center">
                <AsinPill asin={order.asin} />
              </h2>
              {getStatusBadge(order.status)}
            </div>
            <p className="text-xs text-muted mt-1.5">
              Buyer: {order.buyer_name || order.buyer_email || order.buyer_id}
              {order.buyer_email && order.buyer_name
                ? ` (${order.buyer_email})`
                : ""}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close modal"
            className="text-muted hover:text-foreground p-1.5 rounded-sm hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body: 2-column detail layout */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-3.5 py-2.5 text-sm text-danger"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left column: Fields */}
            <div className="lg:col-span-7 space-y-5">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-xs text-muted">Profile Name</dt>
                  <dd className="font-medium text-foreground mt-0.5">
                    {order.profile_name}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Brand</dt>
                  <dd className="font-bold text-foreground mt-0.5">
                    {order.brand_name}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Product Ordered</dt>
                  <dd className="font-medium text-foreground mt-0.5">
                    {order.product_ordered_name}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Product Wanted</dt>
                  <dd className="font-medium text-foreground mt-0.5">
                    {order.product_wanted_name}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Platform</dt>
                  <dd className="font-medium text-foreground mt-0.5">
                    {order.platform_label}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Deal Type</dt>
                  <dd className="font-medium text-foreground mt-0.5">
                    {order.deal_type_label}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Order Amount</dt>
                  <dd className="font-semibold font-mono tabular-nums text-foreground mt-0.5">
                    {formatINR(order.order_amount)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Manager</dt>
                  <dd className="font-medium text-foreground mt-0.5">
                    {order.manager_label}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Contact Number</dt>
                  <dd className="font-medium font-mono text-foreground mt-0.5">
                    {order.contact_number}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Submitted</dt>
                  <dd className="font-medium text-foreground mt-0.5">
                    {formatDate(order.submitted_at)}
                  </dd>
                </div>
                {order.approved_at && (
                  <div>
                    <dt className="text-xs text-muted">Approved</dt>
                    <dd className="font-medium text-foreground mt-0.5">
                      {formatDate(order.approved_at)}
                    </dd>
                  </div>
                )}
                {order.completed_at && (
                  <div>
                    <dt className="text-xs text-muted">Completed</dt>
                    <dd className="font-medium text-foreground mt-0.5">
                      {formatDate(order.completed_at)}
                    </dd>
                  </div>
                )}
                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted">Order Link</dt>
                  <dd className="mt-0.5 break-all">
                    <a
                      href={order.order_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-accent hover:underline"
                    >
                      {order.order_link}
                      <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                    </a>
                  </dd>
                </div>
                {order.live_review_link && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-muted">Live Review Link</dt>
                    <dd className="mt-0.5 break-all">
                      <a
                        href={order.live_review_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-accent hover:underline"
                      >
                        {order.live_review_link}
                        <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Right column: Screenshots with click-to-zoom */}
            <div className="lg:col-span-5 space-y-4 border-t lg:border-t-0 lg:border-l border-border pt-4 lg:pt-0 lg:pl-6">
              <h3 className="text-xs font-bold uppercase tracking-[0.04em] text-muted">
                Screenshots
              </h3>

              {loadingImage ? (
                <div className="flex items-center gap-2 text-xs text-muted py-4">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading
                  screenshots...
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted">
                      Phase 1 — Order ID Screenshot
                    </p>
                    {signedUrl ? (
                      <button
                        type="button"
                        onClick={() => setZoomUrl(signedUrl)}
                        className="w-full text-left rounded-lg border border-border bg-surface-2 p-2 hover:border-accent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <img
                          src={signedUrl}
                          alt={`Order ID Screenshot for ${order.asin}`}
                          className="max-h-44 w-full rounded-sm object-contain"
                        />
                        <span className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-accent">
                          <Maximize2 className="w-3 h-3" /> Click to zoom
                        </span>
                      </button>
                    ) : (
                      <p className="text-xs text-faint italic">Unavailable</p>
                    )}
                  </div>

                  {order.phase2_submitted_at && (
                    <div className="space-y-2.5 pt-2 border-t border-border">
                      <p className="text-xs font-medium text-muted">
                        Phase 2 — Submitted {formatDate(order.phase2_submitted_at)}
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: "Delivered", url: phase2Urls.delivered },
                          { label: "Review", url: phase2Urls.liveReview },
                          { label: "Feedback", url: phase2Urls.sellerFeedback },
                        ].map((item) => (
                          <div key={item.label} className="space-y-1">
                            <p className="text-[11px] text-muted truncate">
                              {item.label}
                            </p>
                            {item.url ? (
                              <button
                                type="button"
                                onClick={() => setZoomUrl(item.url)}
                                className="w-full rounded-md border border-border bg-surface-2 p-1 hover:border-accent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <img
                                  src={item.url}
                                  alt={item.label}
                                  className="h-20 w-full object-contain rounded-sm"
                                />
                              </button>
                            ) : (
                              <p className="text-[11px] text-faint italic">
                                N/A
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {confirmReject && (
            <div className="rounded-md bg-danger-soft border border-danger/30 p-4 space-y-3">
              <p className="text-sm font-medium text-danger">
                Reject and remove this order?
              </p>
              <p className="text-xs text-danger/90">
                This will delete the order record and its uploaded screenshot.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="destructive"
                  size="sm"
                  loading={busy}
                  onClick={handleReject}
                >
                  Confirm Reject &amp; Remove
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  onClick={() => setConfirmReject(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-border bg-surface-2/50 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <Button
            variant="secondary"
            disabled={busy}
            onClick={onClose}
            className="w-full sm:w-auto"
          >
            Close
          </Button>

          {order.status !== "completed" && !confirmReject && (
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() => setConfirmReject(true)}
              className="w-full sm:w-auto"
            >
              <Trash2 className="w-4 h-4" /> Reject
            </Button>
          )}

          {order.status === "pending" && (
            <Button
              variant="primary"
              loading={busy}
              onClick={handleApprove}
              className="w-full sm:w-auto"
            >
              {!busy && <CheckCircle2 className="w-4 h-4" />}
              Approve Phase 1
            </Button>
          )}

          {order.status === "approved" && (
            <Button
              variant="primary"
              loading={busy}
              onClick={handleComplete}
              className="w-full sm:w-auto"
            >
              {!busy && <CheckCircle2 className="w-4 h-4" />}
              Mark Completed
            </Button>
          )}
        </div>
      </Dialog>

      <Dialog
        open={Boolean(zoomUrl)}
        onClose={() => setZoomUrl(null)}
        ariaLabel="Zoomed screenshot preview"
        className="max-w-4xl p-3 relative"
      >
        <button
          type="button"
          onClick={() => setZoomUrl(null)}
          aria-label="Close zoom preview"
          className="absolute top-3 right-3 rounded-full bg-surface/90 p-1.5 text-muted hover:text-foreground border border-border"
        >
          <X className="w-5 h-5" />
        </button>
        {zoomUrl && (
          <img
            src={zoomUrl}
            alt="Screenshot full view"
            className="max-h-[82vh] w-full object-contain rounded-sm"
          />
        )}
      </Dialog>
    </>
  );
}
