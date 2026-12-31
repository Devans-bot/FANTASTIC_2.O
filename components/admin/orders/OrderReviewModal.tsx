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
import { logStaffActivity } from "@/lib/audit";
import { logBuyerEvent } from "@/lib/buyer-log";
import { triggerSheetSync } from "@/lib/sheet-sync-client";
import { formatDate, formatINR } from "@/lib/format";
import {
  approvePhase1Order,
  completeOrder,
  getAdminOrderScreenshotUrl,
  markOrderPaid,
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
  onPaid?: (orderId: string, paidAt: string) => void;
  hideBuyerContact?: boolean;
  enableMarkPaid?: boolean;
}

function getStatusBadge(order: AdminOrderItem) {
  if (order.status === "rejected") {
    const label =
      order.rejected_phase === 2
        ? "Phase 2 Rejected"
        : order.rejected_phase === 1
          ? "Phase 1 Rejected"
          : "Rejected";
    return <StatusBadge label={label} variant="destructive" />;
  }
  if (order.status === "completed") {
    return <StatusBadge label="Completed" variant="success" />;
  }
  if (order.status === "approved") {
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
  onPaid,
  hideBuyerContact = false,
  enableMarkPaid = false,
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
  const [rejectionNote, setRejectionNote] = useState("");
  const [confirmPaid, setConfirmPaid] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [zoomUrl, setZoomUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!order) return;
    let cancelled = false;
    setSignedUrl(null);
    setPhase2Urls({ delivered: null, liveReview: null, sellerFeedback: null });
    setConfirmReject(false);
    setRejectionNote("");
    setConfirmPaid(false);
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
    void logStaffActivity(supabase, {
      action: "approve_phase1",
      orderId: order.id,
      asin: order.asin,
      brandName: order.brand_name,
      productName: order.product_wanted_name,
      orderAmount: order.order_amount,
    });
    void logBuyerEvent(supabase, {
      eventType: "phase1_approved",
      buyerId: order.buyer_id,
      buyerName: order.buyer_name || order.profile_name,
      buyerEmail: order.buyer_email,
      orderId: order.id,
      asin: order.asin,
      brandName: order.brand_name,
      productName: order.product_wanted_name,
      orderAmount: order.order_amount,
      details: "Phase 1 form approved — Phase 2 unlocked",
    });
    triggerSheetSync(order.id, "phase1_approved");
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
    const trimmedNote = rejectionNote.trim();
    if (!trimmedNote) {
      setError("Please add a rejection note explaining why this order is rejected.");
      return;
    }
    setBusy(true);
    setError(null);
    const rejectedPhase: 1 | 2 = order.status === "approved" ? 2 : 1;
    const { error: err } = await rejectAndDeleteOrder(
      supabase,
      order.id,
      order.order_id_screenshot_path,
      rejectedPhase,
      trimmedNote
    );
    setBusy(false);
    if (err) {
      setError(err);
      return;
    }
    onRejected(order.id);
  };

  const handleMarkPaid = async () => {
    setBusy(true);
    setError(null);
    const { paidAt, error: err } = await markOrderPaid(supabase, order.id);
    setBusy(false);
    if (err || !paidAt) {
      setError(err ?? "Failed to mark order as paid.");
      return;
    }
    void logStaffActivity(supabase, {
      action: "mark_paid",
      orderId: order.id,
      asin: order.asin,
      brandName: order.brand_name,
      productName: order.product_wanted_name,
      orderAmount: order.order_amount,
    });
    void logBuyerEvent(supabase, {
      eventType: "order_paid",
      buyerId: order.buyer_id,
      buyerName: order.buyer_name || order.profile_name,
      buyerEmail: order.buyer_email,
      orderId: order.id,
      asin: order.asin,
      brandName: order.brand_name,
      productName: order.product_wanted_name,
      orderAmount: order.order_amount,
      details: "Order marked as Paid",
    });
    triggerSheetSync(order.id, "paid");
    setConfirmPaid(false);
    onPaid?.(order.id, paidAt);
  };

  return (
    <>
      <Dialog
        open={Boolean(order)}
        onClose={onClose}
        disableEscape={busy || Boolean(zoomUrl) || confirmReject || confirmPaid}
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
              {getStatusBadge(order)}
              {order.is_paid && (
                <StatusBadge label="Paid" variant="success" />
              )}
            </div>
            <p className="text-xs text-muted mt-1.5">
              Buyer:{" "}
              {hideBuyerContact
                ? order.buyer_name || order.profile_name || "Buyer"
                : `${order.buyer_name || order.buyer_email || order.buyer_id}${
                    order.buyer_email && order.buyer_name
                      ? ` (${order.buyer_email})`
                      : ""
                  }`}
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

        {/* Body: 2-column detail layout with centered PAID watermark when paid */}
        <div className="relative p-6 space-y-6 overflow-y-auto flex-1">
          {order.is_paid && (
            <div
              aria-label="Paid watermark"
              className="pointer-events-none select-none fixed sm:absolute inset-0 z-20 flex items-center justify-center"
            >
              <div className="w-48 h-48 sm:w-56 sm:h-56 rounded-full border-[6px] border-emerald-600/35 bg-emerald-500/12 flex flex-col items-center justify-center -rotate-12 shadow-inner backdrop-blur-[0.5px]">
                <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-full border-2 border-dashed border-emerald-600/45 flex flex-col items-center justify-center px-3 text-center">
                  <span className="text-3xl sm:text-4xl font-black tracking-[0.18em] text-emerald-700/65 dark:text-emerald-400/70">
                    PAID
                  </span>
                  {order.paid_at && (
                    <span className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-700/65 dark:text-emerald-400/70">
                      {formatDate(order.paid_at)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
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
                  <dt className="text-xs text-muted">Deliverables</dt>
                  <dd className="font-medium text-foreground mt-0.5">
                    {order.deliverables || "—"}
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
                {!hideBuyerContact && (
                  <div>
                    <dt className="text-xs text-muted">Contact Number</dt>
                    <dd className="font-medium font-mono text-foreground mt-0.5">
                      {order.contact_number || "—"}
                    </dd>
                  </div>
                )}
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
                {order.paid_at && (
                  <div>
                    <dt className="text-xs text-muted">Paid On</dt>
                    <dd className="font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                      {formatDate(order.paid_at)}
                    </dd>
                  </div>
                )}
                {order.expires_at && (
                  <div>
                    <dt className="text-xs text-muted">Auto-Expires On</dt>
                    <dd className="font-medium text-foreground mt-0.5">
                      {formatDate(order.expires_at)}
                    </dd>
                  </div>
                )}
                {order.status === "rejected" && order.rejection_note && (
                  <div className="sm:col-span-2 rounded-md bg-danger-soft border border-danger/30 p-3">
                    <dt className="text-xs font-semibold text-danger">
                      Rejection Note
                    </dt>
                    <dd className="text-sm text-danger mt-1 whitespace-pre-wrap">
                      {order.rejection_note}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-xs text-muted">Order ID</dt>
                  <dd className="font-medium font-mono text-foreground mt-0.5">
                    {order.order_number || "—"}
                  </dd>
                </div>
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

          {order.status !== "completed" &&
            order.status !== "rejected" &&
            !confirmReject && (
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

          {enableMarkPaid &&
            order.status === "completed" &&
            !order.is_paid &&
            !confirmPaid && (
              <Button
                variant="primary"
                disabled={busy}
                onClick={() => setConfirmPaid(true)}
                className="w-full sm:w-auto"
              >
                <CheckCircle2 className="w-4 h-4" />
                Mark Paid
              </Button>
            )}
        </div>
      </Dialog>

      {/* Dedicated Mark Paid Confirmation Popup */}
      <Dialog
        open={confirmPaid}
        onClose={() => {
          if (!busy) {
            setConfirmPaid(false);
            setError(null);
          }
        }}
        disableEscape={busy}
        labelledBy="mark-paid-popup-title"
        className="max-w-md overflow-hidden"
      >
        <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-border">
          <div className="space-y-1">
            <h3
              id="mark-paid-popup-title"
              className="text-base font-semibold text-foreground"
            >
              Confirm Mark as Paid
            </h3>
            <div className="flex items-center gap-2 text-xs text-muted">
              <AsinPill asin={order.asin} />
              <span className="truncate">{order.brand_name}</span>
              <span className="font-mono font-semibold text-foreground">
                · {formatINR(order.order_amount)}
              </span>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setConfirmPaid(false);
              setError(null);
            }}
            aria-label="Close mark paid dialog"
            className="text-muted hover:text-foreground p-1 rounded-sm hover:bg-surface-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-3">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-3.5 py-2.5 text-sm text-danger"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <p className="text-sm font-medium text-foreground">
            Are you sure you want to mark this order as Paid?
          </p>
          <p className="text-xs text-muted">
            Changes cannot be reverted. Once marked paid, this order will get a
            permanent green <strong>PAID</strong> watermark, move to{" "}
            <strong>Status → Paid</strong>, and show as <strong>Paid</strong> on
            the buyer&apos;s dashboard.
          </p>
        </div>

        <div className="px-6 py-4 border-t border-border bg-surface-2/50 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => {
              setConfirmPaid(false);
              setError(null);
            }}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            loading={busy}
            onClick={handleMarkPaid}
            className="w-full sm:w-auto"
          >
            {!busy && <CheckCircle2 className="w-4 h-4" />}
            Proceed &amp; Mark Paid
          </Button>
        </div>
      </Dialog>

      {/* Dedicated Reject Order Popup */}
      <Dialog
        open={confirmReject}
        onClose={() => {
          if (!busy) {
            setConfirmReject(false);
            setRejectionNote("");
            setError(null);
          }
        }}
        disableEscape={busy}
        labelledBy="reject-order-popup-title"
        className="max-w-md overflow-hidden"
      >
        <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-border">
          <div className="space-y-1">
            <h3
              id="reject-order-popup-title"
              className="text-base font-semibold text-foreground"
            >
              Reject {order.status === "approved" ? "Phase 2" : "Phase 1"} Order
            </h3>
            <div className="flex items-center gap-2 text-xs text-muted">
              <AsinPill asin={order.asin} />
              <span className="truncate">{order.brand_name}</span>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setConfirmReject(false);
              setRejectionNote("");
              setError(null);
            }}
            aria-label="Close reject dialog"
            className="text-muted hover:text-foreground p-1 rounded-sm hover:bg-surface-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-3.5 py-2.5 text-sm text-danger"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <p className="text-xs text-muted">
            Enter a reason for rejecting this order. This note will be emailed
            to the buyer and shown in their <strong>Rejected</strong> tab.
          </p>

          <div>
            <label
              htmlFor="rejection-note-input"
              className="block text-xs font-semibold uppercase tracking-[0.04em] text-muted mb-1.5"
            >
              Rejection Note <span className="text-danger">*</span>
            </label>
            <textarea
              id="rejection-note-input"
              rows={4}
              autoFocus
              required
              value={rejectionNote}
              onChange={(e) => setRejectionNote(e.target.value)}
              placeholder="e.g. Order screenshot is blurry, ASIN mismatch, or incorrect order amount..."
              className="w-full rounded-md border border-border bg-surface px-3 py-2.5 text-sm text-foreground placeholder:text-faint focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        <div className="px-6 py-4 border-t border-border bg-surface-2/50 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => {
              setConfirmReject(false);
              setRejectionNote("");
              setError(null);
            }}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            loading={busy}
            disabled={busy || !rejectionNote.trim()}
            onClick={handleReject}
            className="w-full sm:w-auto"
          >
            {!busy && <Trash2 className="w-4 h-4" />}
            Confirm Reject
          </Button>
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
