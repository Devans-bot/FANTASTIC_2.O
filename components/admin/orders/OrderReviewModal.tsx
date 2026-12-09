"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import StatusBadge from "@/components/common/StatusBadge";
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
    return <StatusBadge label="Approved Phase 1" variant="default" />;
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

  useEffect(() => {
    if (!order) return;
    let cancelled = false;
    setSignedUrl(null);
    setPhase2Urls({ delivered: null, liveReview: null, sellerFeedback: null });
    setConfirmReject(false);
    setError(null);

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

  useEffect(() => {
    if (!order) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [order, busy, onClose]);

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
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-order-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
    >
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] flex flex-col shadow-xl border border-gray-200">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-gray-200">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2
                id="review-order-title"
                className="text-lg font-bold text-gray-900 font-mono"
              >
                {order.asin}
              </h2>
              {getStatusBadge(order.status)}
            </div>
            <p className="text-xs text-gray-500 mt-1">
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
            className="text-gray-400 hover:text-gray-600 p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-gray-500">Profile Name</dt>
              <dd className="font-medium text-gray-900 mt-0.5">
                {order.profile_name}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Brand</dt>
              <dd className="font-medium text-gray-900 mt-0.5">
                {order.brand_name}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Product Ordered</dt>
              <dd className="font-medium text-gray-900 mt-0.5">
                {order.product_ordered_name}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Product Wanted</dt>
              <dd className="font-medium text-gray-900 mt-0.5">
                {order.product_wanted_name}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Platform</dt>
              <dd className="font-medium text-gray-900 mt-0.5">
                {order.platform_label}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Deal Type</dt>
              <dd className="font-medium text-gray-900 mt-0.5">
                {order.deal_type_label}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Order Amount</dt>
              <dd className="font-semibold text-gray-900 mt-0.5">
                {formatINR(order.order_amount)}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Manager</dt>
              <dd className="font-medium text-gray-900 mt-0.5">
                {order.manager_label}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Contact Number</dt>
              <dd className="font-medium text-gray-900 mt-0.5">
                {order.contact_number}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Submitted</dt>
              <dd className="font-medium text-gray-900 mt-0.5">
                {formatDate(order.submitted_at)}
              </dd>
            </div>
            {order.approved_at && (
              <div>
                <dt className="text-gray-500">Approved</dt>
                <dd className="font-medium text-gray-900 mt-0.5">
                  {formatDate(order.approved_at)}
                </dd>
              </div>
            )}
            {order.completed_at && (
              <div>
                <dt className="text-gray-500">Completed</dt>
                <dd className="font-medium text-gray-900 mt-0.5">
                  {formatDate(order.completed_at)}
                </dd>
              </div>
            )}
            <div className="sm:col-span-2">
              <dt className="text-gray-500">Order Link</dt>
              <dd className="mt-0.5 break-all">
                <a
                  href={order.order_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
                >
                  {order.order_link}
                  <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                </a>
              </dd>
            </div>
          </dl>

          {/* Phase 1 Screenshot */}
          <div className="border-t border-gray-100 pt-4 space-y-2">
            <h3 className="text-sm font-semibold text-gray-900">
              Phase 1 — Order ID Screenshot
            </h3>
            {loadingImage ? (
              <div className="flex items-center gap-2 text-xs text-gray-500 py-4">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading
                screenshot...
              </div>
            ) : signedUrl ? (
              <div className="space-y-2">
                <img
                  src={signedUrl}
                  alt={`Order ID Screenshot for ${order.asin}`}
                  className="max-h-64 rounded-md border border-gray-200 object-contain bg-gray-50"
                />
                <a
                  href={signedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                >
                  Open full size in new tab
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ) : (
              <p className="text-xs text-gray-500 italic">
                Screenshot unavailable.
              </p>
            )}
          </div>

          {/* Phase 2 Details */}
          {order.phase2_submitted_at && (
            <div className="border-t border-gray-100 pt-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-gray-900">
                  Phase 2 — Post-Delivery Details
                </h3>
                <span className="text-xs text-gray-500">
                  Submitted {formatDate(order.phase2_submitted_at)}
                </span>
              </div>

              {order.live_review_link && (
                <div className="text-sm break-all">
                  <span className="text-gray-500 block">Live Review Link</span>
                  <a
                    href={order.live_review_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-indigo-600 hover:underline mt-0.5"
                  >
                    {order.live_review_link}
                    <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                  </a>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { label: "Delivered Screenshot", url: phase2Urls.delivered },
                  { label: "Live Review Screenshot", url: phase2Urls.liveReview },
                  {
                    label: "Seller Feedback Screenshot",
                    url: phase2Urls.sellerFeedback,
                  },
                ].map((item) => (
                  <div key={item.label} className="space-y-1.5">
                    <p className="text-xs font-medium text-gray-500">
                      {item.label}
                    </p>
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block rounded border border-gray-200 bg-gray-50 p-1.5 hover:border-indigo-300"
                      >
                        <img
                          src={item.url}
                          alt={item.label}
                          className="max-h-36 w-full object-contain rounded"
                        />
                      </a>
                    ) : (
                      <p className="text-xs text-gray-400 italic">
                        Unavailable
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {confirmReject && (
            <div className="rounded-md bg-red-50 border border-red-200 p-4 space-y-3">
              <p className="text-sm font-medium text-red-900">
                Reject and remove this order?
              </p>
              <p className="text-xs text-red-700">
                This will delete the order record and its uploaded screenshot.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleReject}
                  className="px-3 py-1.5 rounded bg-red-600 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {busy ? "Removing..." : "Confirm Reject & Remove"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmReject(false)}
                  className="px-3 py-1.5 rounded border border-gray-300 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-gray-200 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Close
          </button>

          {order.status !== "completed" && !confirmReject && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmReject(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md border border-red-300 bg-white text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4" /> Reject
            </button>
          )}

          {order.status === "pending" && (
            <button
              type="button"
              disabled={busy}
              onClick={handleApprove}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-green-600 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              Approve Phase 1
            </button>
          )}

          {order.status === "approved" && (
            <button
              type="button"
              disabled={busy}
              onClick={handleComplete}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-indigo-600 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              Mark Completed
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
