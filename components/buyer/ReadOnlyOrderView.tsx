"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  Maximize2,
  Send,
  X,
} from "lucide-react";
import ScreenshotUpload from "@/components/buyer/ScreenshotUpload";
import StageToggle from "@/components/buyer/StageToggle";
import { formatDate, formatINR } from "@/lib/format";
import { submitPhase2Order } from "@/lib/queries/buyer";
import {
  deleteOrderScreenshot,
  getSignedScreenshotUrl,
  uploadOrderScreenshot,
} from "@/lib/storage";
import { createClient } from "@/lib/supabase/client";
import type { BuyerOrderDetail } from "@/types/db";

interface ReadOnlyOrderViewProps {
  order: BuyerOrderDetail;
}

export default function ReadOnlyOrderView({
  order: initialOrder,
}: ReadOnlyOrderViewProps) {
  const router = useRouter();
  const supabase = createClient();

  const [order, setOrder] = useState<BuyerOrderDetail>(initialOrder);
  const [phase, setPhase] = useState<1 | 2>(
    initialOrder.status === "approved" && !initialOrder.phase2_submitted_at
      ? 2
      : 1
  );
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // Phase 2 form state (when status === 'approved' and not yet submitted)
  const [deliveredFile, setDeliveredFile] = useState<File | null>(null);
  const [liveReviewFile, setLiveReviewFile] = useState<File | null>(null);
  const [liveReviewLink, setLiveReviewLink] = useState("");
  const [sellerFeedbackFile, setSellerFeedbackFile] = useState<File | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const trimmedReviewLink = liveReviewLink.trim();
  const isReviewLinkValid =
    trimmedReviewLink.startsWith("http://") ||
    trimmedReviewLink.startsWith("https://");

  const isPhase2Valid =
    Boolean(deliveredFile) &&
    Boolean(liveReviewFile) &&
    isReviewLinkValid &&
    Boolean(sellerFeedbackFile);

  const handleSubmitPhase2 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !isPhase2Valid ||
      !deliveredFile ||
      !liveReviewFile ||
      !sellerFeedbackFile ||
      submitting
    ) {
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    const uploadedPaths: string[] = [];

    try {
      const [delRes, revRes, fbRes] = await Promise.all([
        uploadOrderScreenshot(supabase, order.buyer_id, deliveredFile),
        uploadOrderScreenshot(supabase, order.buyer_id, liveReviewFile),
        uploadOrderScreenshot(supabase, order.buyer_id, sellerFeedbackFile),
      ]);

      if (delRes.path) uploadedPaths.push(delRes.path);
      if (revRes.path) uploadedPaths.push(revRes.path);
      if (fbRes.path) uploadedPaths.push(fbRes.path);

      const uploadErr = delRes.error || revRes.error || fbRes.error;
      if (uploadErr || !delRes.path || !revRes.path || !fbRes.path) {
        await Promise.all(
          uploadedPaths.map((p) => deleteOrderScreenshot(supabase, p))
        );
        setError(uploadErr ?? "Failed to upload one or more screenshots.");
        setSubmitting(false);
        return;
      }

      const { phase2SubmittedAt, error: submitErr } = await submitPhase2Order(
        supabase,
        order.id,
        {
          deliveredScreenshotPath: delRes.path,
          liveReviewScreenshotPath: revRes.path,
          liveReviewLink: trimmedReviewLink,
          sellerFeedbackScreenshotPath: fbRes.path,
        }
      );

      if (submitErr || !phase2SubmittedAt) {
        await Promise.all(
          uploadedPaths.map((p) => deleteOrderScreenshot(supabase, p))
        );
        setError(submitErr ?? "Failed to submit Phase 2 details.");
        setSubmitting(false);
        return;
      }

      const [signedDel, signedRev, signedFb] = await Promise.all([
        getSignedScreenshotUrl(supabase, delRes.path),
        getSignedScreenshotUrl(supabase, revRes.path),
        getSignedScreenshotUrl(supabase, fbRes.path),
      ]);

      setOrder((prev) => ({
        ...prev,
        delivered_screenshot_path: delRes.path,
        signedDeliveredUrl: signedDel,
        live_review_screenshot_path: revRes.path,
        signedLiveReviewUrl: signedRev,
        live_review_link: trimmedReviewLink,
        seller_feedback_screenshot_path: fbRes.path,
        signedSellerFeedbackUrl: signedFb,
        phase2_submitted_at: phase2SubmittedAt,
      }));
      setSuccess("Phase 2 submitted! Waiting for admin Phase 2 review.");
      router.refresh();
    } catch (err: unknown) {
      await Promise.all(
        uploadedPaths.map((p) => deleteOrderScreenshot(supabase, p))
      );
      setError(
        err instanceof Error ? err.message : "Failed to submit Phase 2."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const renderScreenshotThumb = (
    label: string,
    url: string | null | undefined
  ) => (
    <div>
      <dt className="text-gray-500 mb-2">{label}</dt>
      <dd>
        {url ? (
          <button
            type="button"
            onClick={() => setLightboxUrl(url)}
            className="group relative inline-block rounded-lg border border-gray-200 bg-gray-50 p-2 hover:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <img
              src={url}
              alt={label}
              className="max-h-48 w-auto rounded object-contain"
            />
            <span className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-indigo-600">
              <Maximize2 className="w-3.5 h-3.5" /> View larger
            </span>
          </button>
        ) : (
          <p className="text-xs text-gray-500 italic">
            Screenshot unavailable.
          </p>
        )}
      </dd>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <StageToggle stage={phase} onChange={setPhase} />
        <span className="text-xs text-gray-500">
          Submitted {formatDate(order.submitted_at)}
        </span>
      </div>

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-md bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800"
        >
          <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {phase === 2 ? (
        order.status === "pending" ? (
          <section className="bg-amber-50 border border-amber-200 rounded-lg p-8 text-center space-y-3">
            <div className="mx-auto w-11 h-11 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <h2 className="text-base font-semibold text-amber-950">
              Phase 2 Locked
            </h2>
            <p className="text-sm text-amber-800">
              Post-delivery details unlock after admin approval.
            </p>
          </section>
        ) : order.phase2_submitted_at || order.status === "completed" ? (
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5 sm:p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
              <h2 className="text-base font-semibold text-gray-900">
                Phase 2 — Post-Delivery Details
              </h2>
              {order.phase2_submitted_at && (
                <span className="text-xs text-gray-500">
                  Submitted {formatDate(order.phase2_submitted_at)}
                </span>
              )}
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
              <div className="sm:col-span-2">
                <dt className="text-gray-500">Live Review Link</dt>
                <dd className="mt-0.5 break-all">
                  {order.live_review_link ? (
                    <a
                      href={order.live_review_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
                    >
                      {order.live_review_link}
                      <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                    </a>
                  ) : (
                    <span className="text-gray-400">—</span>
                  )}
                </dd>
              </div>

              {renderScreenshotThumb(
                "Delivered Screenshot",
                order.signedDeliveredUrl
              )}
              {renderScreenshotThumb(
                "Live Review Screenshot",
                order.signedLiveReviewUrl
              )}
              {renderScreenshotThumb(
                "Seller Feedback Screenshot",
                order.signedSellerFeedbackUrl
              )}
            </dl>
          </div>
        ) : (
          <form
            onSubmit={handleSubmitPhase2}
            className="bg-white rounded-lg border border-gray-200 shadow-sm p-5 sm:p-6 space-y-5"
          >
            <div className="border-b border-gray-100 pb-3">
              <h2 className="text-base font-semibold text-gray-900">
                Phase 2 Unlocked — Submit Post-Delivery Details
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Your Phase 1 order was approved. Upload your delivery and review
                proof below.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <ScreenshotUpload
              id="delivered-screenshot"
              label="Delivered Screenshot"
              file={deliveredFile}
              disabled={submitting}
              onChange={setDeliveredFile}
            />

            <ScreenshotUpload
              id="live-review-screenshot"
              label="Live Review Screenshot"
              file={liveReviewFile}
              disabled={submitting}
              onChange={setLiveReviewFile}
            />

            <div className="space-y-1.5">
              <label
                htmlFor="live-review-link"
                className="block text-sm font-medium text-gray-700"
              >
                Live Review Link <span className="text-red-500">*</span>
              </label>
              <input
                id="live-review-link"
                type="url"
                required
                disabled={submitting}
                value={liveReviewLink}
                onChange={(e) => setLiveReviewLink(e.target.value)}
                placeholder="https://amazon.in/review/..."
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              {liveReviewLink && !isReviewLinkValid && (
                <p className="text-xs text-red-600">
                  Link must start with http:// or https://.
                </p>
              )}
            </div>

            <ScreenshotUpload
              id="seller-feedback-screenshot"
              label="Seller Feedback Screenshot"
              file={sellerFeedbackFile}
              disabled={submitting}
              onChange={setSellerFeedbackFile}
            />

            <div className="pt-2 flex justify-end border-t border-gray-100">
              <button
                type="submit"
                disabled={!isPhase2Valid || submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-md bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Submitting Phase 2...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Submit Phase 2
                  </>
                )}
              </button>
            </div>
          </form>
        )
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5 sm:p-6 space-y-6">
          {/* Profile Information */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500 border-b border-gray-100 pb-2">
              Profile Information
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-gray-500">Profile Name</dt>
                <dd className="mt-0.5 font-medium text-gray-900">
                  {order.profile_name}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Brand</dt>
                <dd className="mt-0.5 font-medium text-gray-900">
                  {order.brand_name}
                </dd>
              </div>
            </dl>
          </section>

          {/* Product Details */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500 border-b border-gray-100 pb-2">
              Product Details
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-gray-500">Product Ordered</dt>
                <dd className="mt-0.5 font-medium text-gray-900">
                  {order.product_ordered_name}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Product Wanted</dt>
                <dd className="mt-0.5 font-medium text-gray-900">
                  {order.product_wanted_name}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">ASIN</dt>
                <dd className="mt-0.5 font-mono font-semibold text-gray-900">
                  {order.asin}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Platform</dt>
                <dd className="mt-0.5 font-medium text-gray-900">
                  {order.platform_label}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Deal Type</dt>
                <dd className="mt-0.5 font-medium text-gray-900">
                  {order.deal_type_label}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Order Amount</dt>
                <dd className="mt-0.5 font-semibold text-gray-900">
                  {formatINR(order.order_amount)}
                </dd>
              </div>
            </dl>
          </section>

          {/* Order & Manager */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500 border-b border-gray-100 pb-2">
              Order &amp; Manager
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-gray-500">Manager</dt>
                <dd className="mt-0.5 font-medium text-gray-900">
                  {order.manager_label}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Contact Number</dt>
                <dd className="mt-0.5 font-medium text-gray-900">
                  {order.contact_number}
                </dd>
              </div>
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
              <div className="sm:col-span-2">
                {renderScreenshotThumb(
                  "Order ID Screenshot",
                  order.signedScreenshotUrl
                )}
              </div>
            </dl>
          </section>
        </div>
      )}

      {lightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Screenshot preview"
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full bg-white rounded-lg p-3 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              aria-label="Close preview"
              className="absolute top-3 right-3 rounded-full bg-white/90 p-1.5 text-gray-700 hover:text-gray-900 shadow border border-gray-200"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxUrl}
              alt="Screenshot full view"
              className="max-h-[82vh] w-full object-contain rounded"
            />
          </div>
        </div>
      )}
    </div>
  );
}
