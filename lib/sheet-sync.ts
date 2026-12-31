import { getSignedScreenshotUrl } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/**
 * Server-only Google Sheet sync. Sends one full order row to the Apps Script
 * web app (GOOGLE_SHEET_WEBHOOK_URL). Never throws: a sheet outage must not
 * block approvals, payments, or buyer submissions.
 */

function getStatusLabel(row: any): string {
  if (row.is_paid) return "Paid";
  if (row.status === "rejected") {
    return row.rejected_phase === 2 ? "Phase 2 Rejected" : "Phase 1 Rejected";
  }
  if (row.status === "completed") return "Phase 2 Approved";
  if (row.status === "approved") {
    return row.phase2_submitted_at ? "Phase 2 Submitted" : "Phase 1 Approved";
  }
  return "Phase 1 Pending";
}

async function postToSheet(payload: Record<string, unknown>): Promise<void> {
  const url = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  const secret = process.env.GOOGLE_SHEET_SECRET;
  if (!url || !secret) return;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, ...payload }),
      redirect: "follow",
      signal: controller.signal,
    });
  } catch {
    // Non-blocking sheet sync
  } finally {
    clearTimeout(timer);
  }
}

export async function syncOrderToSheet(
  orderId: string,
  event: string
): Promise<void> {
  try {
    const adminSupabase = createAdminClient();
    const { data: row } = await adminSupabase
      .from("orders")
      .select(
        "*, asin_orders(asin), brands(name), product_ordered:products!product_ordered_id(name), product_wanted:products!product_wanted_id(name), platform:form_options!platform_id(label), deal_type:form_options!deal_type_id(label), manager:form_options!manager_id(label)"
      )
      .eq("id", orderId)
      .maybeSingle();

    if (!row) return;
    const r = row as any;

    const [
      profileRes,
      orderScreenshotUrl,
      deliveredScreenshotUrl,
      reviewScreenshotUrl,
      sellerFeedbackScreenshotUrl,
    ] = await Promise.all([
      adminSupabase
        .from("profiles")
        .select("full_name, email")
        .eq("id", r.buyer_id)
        .maybeSingle(),
      r.order_id_screenshot_path
        ? getSignedScreenshotUrl(
            adminSupabase,
            r.order_id_screenshot_path,
            ONE_YEAR_SECONDS
          )
        : Promise.resolve(null),
      r.delivered_screenshot_path
        ? getSignedScreenshotUrl(
            adminSupabase,
            r.delivered_screenshot_path,
            ONE_YEAR_SECONDS
          )
        : Promise.resolve(null),
      r.live_review_screenshot_path
        ? getSignedScreenshotUrl(
            adminSupabase,
            r.live_review_screenshot_path,
            ONE_YEAR_SECONDS
          )
        : Promise.resolve(null),
      r.seller_feedback_screenshot_path
        ? getSignedScreenshotUrl(
            adminSupabase,
            r.seller_feedback_screenshot_path,
            ONE_YEAR_SECONDS
          )
        : Promise.resolve(null),
    ]);

    const profile = profileRes.data;

    await postToSheet({
      action: "upsert",
      event,
      order: {
        order_id: r.id,
        submitted_at: r.submitted_at ?? "",
        status: getStatusLabel(r),
        is_paid: Boolean(r.is_paid),
        paid_at: r.paid_at ?? "",
        buyer_name: profile?.full_name ?? "",
        buyer_email: profile?.email ?? "",
        profile_name: r.profile_name ?? "",
        contact_number: r.contact_number ?? "",
        asin: r.asin_orders?.asin ?? "",
        brand: r.brands?.name ?? "",
        product_ordered: r.product_ordered?.name ?? "",
        product_wanted: r.product_wanted?.name ?? "",
        platform: r.platform?.label ?? "",
        deal_type: r.deal_type?.label ?? "",
        deliverables: r.deliverables ?? "",
        manager: r.manager?.label ?? "",
        order_amount: Number(r.order_amount ?? 0),
        order_number: r.order_number ?? "",
        order_link: r.order_link ?? "",
        order_screenshot_url: orderScreenshotUrl ?? "",
        approved_at: r.approved_at ?? "",
        phase2_submitted_at: r.phase2_submitted_at ?? "",
        live_review_link: r.live_review_link ?? "",
        delivered_screenshot_url: deliveredScreenshotUrl ?? "",
        review_screenshot_url: reviewScreenshotUrl ?? "",
        seller_feedback_screenshot_url: sellerFeedbackScreenshotUrl ?? "",
        completed_at: r.completed_at ?? "",
        rejected_phase: r.rejected_phase ?? "",
        rejected_at: r.rejected_at ?? "",
        rejection_note: r.rejection_note ?? "",
        expires_at: r.expires_at ?? "",
      },
    });
  } catch {
    // Non-blocking sheet sync
  }
}

export async function deleteOrdersFromSheet(orderIds: string[]): Promise<void> {
  if (orderIds.length === 0) return;
  await postToSheet({ action: "delete", order_ids: orderIds });
}
