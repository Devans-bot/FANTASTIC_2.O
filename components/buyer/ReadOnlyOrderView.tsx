"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Lock,
  Maximize2,
  Send,
  X,
} from "lucide-react";
import ScreenshotUpload from "@/components/buyer/ScreenshotUpload";
import StageToggle from "@/components/buyer/StageToggle";
import { Button } from "@/components/ui/button";
import { AsinPill } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { logBuyerEvent } from "@/lib/buyer-log";
import { triggerSheetSync } from "@/lib/sheet-sync-client";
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

  useEffect(() => {
    setOrder(initialOrder);
  }, [initialOrder]);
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
      triggerSheetSync(order.id, "phase2_submitted");
      void logBuyerEvent(supabase, {
        eventType: "order_submitted_phase2",
        buyerId: order.buyer_id,
        buyerName: order.profile_name,
        orderId: order.id,
        asin: order.asin,
        brandName: order.brand_name,
        productName: order.product_wanted_name,
        orderAmount: order.order_amount,
        details: "Submitted Phase 2 post-delivery form",
      });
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
      <dt className="text-muted mb-2">{label}</dt>
      <dd>
        {url ? (
          <button
            type="button"
            onClick={() => setLightboxUrl(url)}
            className="group relative inline-block rounded-lg border border-border bg-surface-2 p-2 hover:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <img
              src={url}
              alt={label}
              className="max-h-48 w-auto rounded object-contain"
            />
            <span className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-accent">
              <Maximize2 className="w-3.5 h-3.5" /> View larger
            </span>
          </button>
        ) : (
          <p className="text-xs text-muted italic">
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
        <span className="text-xs text-muted">
          Submitted {formatDate(order.submitted_at)}
        </span>
      </div>

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-md bg-success-soft border border-success/30 px-4 py-3 text-sm text-success"
        >
          <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {phase === 2 ? (
        order.status === "pending" ? (
          <section className="bg-surface rounded-lg border border-border p-8 text-center space-y-3">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 text-muted flex items-center justify-center border border-border">
              <Lock className="w-5 h-5" />
            </div>
            <h2 className="text-base font-semibold text-foreground">
              Phase 2 Locked
            </h2>
            <p className="text-sm text-muted">
              Unlocks after admin approval.
            </p>
          </section>
        ) : order.phase2_submitted_at || order.status === "completed" ? (
          <div className="bg-surface rounded-lg border border-border shadow-sm p-5 sm:p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <h2 className="text-base font-semibold text-foreground">
                Phase 2 — Post-Delivery Details
              </h2>
              {order.phase2_submitted_at && (
                <span className="text-xs text-muted">
                  Submitted {formatDate(order.phase2_submitted_at)}
                </span>
              )}
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
              <div className="sm:col-span-2">
                <dt className="text-muted">Live Review Link</dt>
                <dd className="mt-0.5 break-all">
                  {order.live_review_link ? (
                    <a
                      href={order.live_review_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-accent hover:underline"
                    >
                      {order.live_review_link}
                      <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                    </a>
                  ) : (
                    <span className="text-faint">—</span>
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
            className="bg-surface rounded-lg border border-border p-5 sm:p-6 space-y-5 pb-24 sm:pb-6"
          >
            <div className="border-b border-border pb-3">
              <h2 className="text-base font-semibold text-foreground">
                Phase 2 Unlocked — Submit Post-Delivery Details
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Your Phase 1 order was approved. Upload your delivery and review
                proof below.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-3.5 py-2.5 text-sm text-danger"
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

            <FormField
              id="live-review-link"
              label="Live Review Link"
              required
              error={
                liveReviewLink && !isReviewLinkValid
                  ? "Link must start with http:// or https://."
                  : null
              }
            >
              <Input
                id="live-review-link"
                type="url"
                required
                disabled={submitting}
                error={Boolean(liveReviewLink && !isReviewLinkValid)}
                value={liveReviewLink}
                onChange={(e) => setLiveReviewLink(e.target.value)}
                placeholder="https://amazon.in/review/..."
              />
            </FormField>

            <ScreenshotUpload
              id="seller-feedback-screenshot"
              label="Seller Feedback Screenshot"
              file={sellerFeedbackFile}
              disabled={submitting}
              onChange={setSellerFeedbackFile}
            />

            <div className="fixed sm:static bottom-0 left-0 right-0 z-20 bg-surface/95 sm:bg-transparent backdrop-blur-md sm:backdrop-blur-none border-t border-border p-4 sm:p-0 sm:pt-4 flex justify-end">
              <Button
                type="submit"
                variant="primary"
                loading={submitting}
                disabled={!isPhase2Valid}
                className="w-full sm:w-auto"
              >
                {!submitting && <Send className="w-4 h-4" />}
                {submitting ? "Submitting Phase 2..." : "Submit Phase 2"}
              </Button>
            </div>
          </form>
        )
      ) : (
        <div className="bg-surface rounded-lg border border-border shadow-sm p-5 sm:p-6 space-y-6">
          {/* Profile Information */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted border-b border-border pb-2">
              Profile Information
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-muted">Profile Name</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {order.profile_name}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Brand</dt>
                <dd className="mt-0.5 font-bold text-foreground">
                  {order.brand_name}
                </dd>
              </div>
            </dl>
          </section>

          {/* Product Details */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted border-b border-border pb-2">
              Product Details
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-muted">Product Ordered</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {order.product_ordered_name}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Product Wanted</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {order.product_wanted_name}
                </dd>
              </div>
              <div>
                <dt className="text-muted">ASIN</dt>
                <dd className="mt-1">
                  <AsinPill asin={order.asin} />
                </dd>
              </div>
              <div>
                <dt className="text-muted">Platform</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {order.platform_label}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Deal Type</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {order.deal_type_label}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Deliverables</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {order.deliverables || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Order Amount</dt>
                <dd className="mt-0.5 font-semibold font-mono tabular-nums text-foreground">
                  {formatINR(order.order_amount)}
                </dd>
              </div>
            </dl>
          </section>

          {/* Order & Manager */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted border-b border-border pb-2">
              Order &amp; Manager
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-muted">Manager</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {order.manager_label}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Contact Number</dt>
                <dd className="mt-0.5 font-medium font-mono text-foreground">
                  {order.contact_number}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Order ID</dt>
                <dd className="mt-0.5 font-medium font-mono text-foreground">
                  {order.order_number || "—"}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted">Order Link</dt>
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

      <Dialog
        open={Boolean(lightboxUrl)}
        onClose={() => setLightboxUrl(null)}
        ariaLabel="Screenshot preview"
        className="max-w-4xl p-3 relative"
      >
        <button
          type="button"
          onClick={() => setLightboxUrl(null)}
          aria-label="Close preview"
          className="absolute top-3 right-3 rounded-full bg-surface/90 p-1.5 text-muted hover:text-foreground border border-border"
        >
          <X className="w-5 h-5" />
        </button>
        {lightboxUrl && (
          <img
            src={lightboxUrl}
            alt="Screenshot full view"
            className="max-h-[82vh] w-full object-contain rounded-sm"
          />
        )}
      </Dialog>
    </div>
  );
}
