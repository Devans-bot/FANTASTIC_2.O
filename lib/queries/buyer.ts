import type { SupabaseClient } from "@supabase/supabase-js";
import { getSignedScreenshotUrl } from "@/lib/storage";
import type {
  Brand,
  BuyerOrderDetail,
  BuyerOrderSummary,
  FormOption,
  FormOptionKind,
  OpenAsinOption,
  Product,
  SubmitPhase1OrderResult,
} from "@/types/db";

export async function getBrands(
  supabase: SupabaseClient
): Promise<{ data: Brand[]; error: string | null }> {
  const { data, error } = await supabase
    .from("brands")
    .select("id, name, is_hidden, created_at")
    .eq("is_hidden", false)
    .order("name", { ascending: true });

  if (error) {
    return { data: [], error: error.message };
  }
  return { data: (data ?? []) as Brand[], error: null };
}

export async function getProductsByBrand(
  supabase: SupabaseClient,
  brandId: string
): Promise<{ data: Product[]; error: string | null }> {
  const { data, error } = await supabase
    .from("products")
    .select("id, brand_id, name, is_hidden, created_at")
    .eq("brand_id", brandId)
    .eq("is_hidden", false)
    .order("name", { ascending: true });

  if (error) {
    return { data: [], error: error.message };
  }
  return { data: (data ?? []) as Product[], error: null };
}

export async function getOpenAsinsByBrand(
  supabase: SupabaseClient,
  brandId: string
): Promise<{ data: OpenAsinOption[]; error: string | null }> {
  const { data, error } = await supabase
    .from("asin_orders")
    .select(
      "id, asin, product_id, submission_limit, submission_count, products!inner(name, brand_id, is_hidden)"
    )
    .eq("is_hidden", false)
    .eq("products.brand_id", brandId)
    .eq("products.is_hidden", false)
    .order("asin", { ascending: true });

  if (error) {
    return { data: [], error: error.message };
  }

  const openAsins = (data ?? [])
    .filter(
      (row: { submission_count: number; submission_limit: number }) =>
        row.submission_count < row.submission_limit
    )
    .map((row: any) => ({
      id: row.id as string,
      asin: row.asin as string,
      product_id: row.product_id as string,
      products: row.products ? { name: row.products.name as string } : null,
    }));

  return { data: openAsins, error: null };
}

export async function getFormOptions(
  supabase: SupabaseClient,
  kind: FormOptionKind
): Promise<{ data: FormOption[]; error: string | null }> {
  const { data, error } = await supabase
    .from("form_options")
    .select("id, kind, label, is_hidden, sort_order")
    .eq("kind", kind)
    .eq("is_hidden", false)
    .order("sort_order", { ascending: true });

  if (error) {
    return { data: [], error: error.message };
  }
  return { data: (data ?? []) as FormOption[], error: null };
}

export async function getMyOrders(
  supabase: SupabaseClient
): Promise<{ data: BuyerOrderSummary[]; error: string | null }> {
  const baseColumns =
    "id, profile_name, order_amount, status, submitted_at, approved_at, completed_at, asin_orders(asin), brands(name), product_wanted:products!product_wanted_id(name)";

  let { data, error } = await supabase
    .from("orders")
    .select(
      `${baseColumns}, phase2_submitted_at, rejected_phase, rejected_at, rejection_note, is_paid, paid_at`
    )
    .order("submitted_at", { ascending: false });

  if (error?.code === "42703") {
    const p2Res = await supabase
      .from("orders")
      .select(`${baseColumns}, phase2_submitted_at`)
      .order("submitted_at", { ascending: false });
    data = p2Res.data as any;
    error = p2Res.error;

    if (error?.code === "42703") {
      const fallbackRes = await supabase
        .from("orders")
        .select(baseColumns)
        .order("submitted_at", { ascending: false });
      data = fallbackRes.data as any;
      error = fallbackRes.error;
    }
  }

  if (error) {
    return { data: [], error: error.message };
  }

  const mapped: BuyerOrderSummary[] = (data ?? []).map((row: any) => ({
    id: row.id,
    profile_name: row.profile_name,
    order_amount: Number(row.order_amount ?? 0),
    status: row.status,
    submitted_at: row.submitted_at,
    approved_at: row.approved_at ?? null,
    completed_at: row.completed_at ?? null,
    phase2_submitted_at: row.phase2_submitted_at ?? null,
    rejected_phase:
      row.rejected_phase === 1 || row.rejected_phase === 2
        ? row.rejected_phase
        : null,
    rejected_at: row.rejected_at ?? null,
    rejection_note: row.rejection_note ?? null,
    is_paid: Boolean(row.is_paid),
    paid_at: row.paid_at ?? null,
    asin: row.asin_orders?.asin ?? "—",
    brand_name: row.brands?.name ?? "—",
    product_wanted_name: row.product_wanted?.name ?? "—",
  }));

  return { data: mapped, error: null };
}

export async function getMyOrder(
  supabase: SupabaseClient,
  id: string
): Promise<{ data: BuyerOrderDetail | null; error: string | null }> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { data: null, error: "Not authenticated" };
  }

  const baseColumns =
    "id, buyer_id, profile_name, order_amount, contact_number, order_link, order_id_screenshot_path, status, submitted_at, approved_at, completed_at, asin_orders(asin), brands(name), product_ordered:products!product_ordered_id(name), product_wanted:products!product_wanted_id(name), platform:form_options!platform_id(label), deal_type:form_options!deal_type_id(label), manager:form_options!manager_id(label)";
  const phase2Columns =
    "delivered_screenshot_path, live_review_screenshot_path, live_review_link, seller_feedback_screenshot_path, phase2_submitted_at";
  const rejectionColumns =
    "rejected_phase, rejected_at, rejection_note, deliverables, order_number, is_paid, paid_at";

  let { data, error } = await supabase
    .from("orders")
    .select(`${baseColumns}, ${phase2Columns}, ${rejectionColumns}`)
    .eq("id", id)
    .eq("buyer_id", user.id)
    .maybeSingle();

  if (error?.code === "42703") {
    const p2Res = await supabase
      .from("orders")
      .select(`${baseColumns}, ${phase2Columns}`)
      .eq("id", id)
      .eq("buyer_id", user.id)
      .maybeSingle();
    data = p2Res.data as any;
    error = p2Res.error;

    if (error?.code === "42703") {
      const fallbackRes = await supabase
        .from("orders")
        .select(baseColumns)
        .eq("id", id)
        .eq("buyer_id", user.id)
        .maybeSingle();
      data = fallbackRes.data as any;
      error = fallbackRes.error;
    }
  }

  if (error) {
    return { data: null, error: error.message };
  }
  if (!data) {
    return { data: null, error: null };
  }

  const row: any = data;
  const [
    signedScreenshotUrl,
    signedDeliveredUrl,
    signedLiveReviewUrl,
    signedSellerFeedbackUrl,
  ] = await Promise.all([
    row.order_id_screenshot_path
      ? getSignedScreenshotUrl(supabase, row.order_id_screenshot_path)
      : Promise.resolve(null),
    row.delivered_screenshot_path
      ? getSignedScreenshotUrl(supabase, row.delivered_screenshot_path)
      : Promise.resolve(null),
    row.live_review_screenshot_path
      ? getSignedScreenshotUrl(supabase, row.live_review_screenshot_path)
      : Promise.resolve(null),
    row.seller_feedback_screenshot_path
      ? getSignedScreenshotUrl(supabase, row.seller_feedback_screenshot_path)
      : Promise.resolve(null),
  ]);

  return {
    data: {
      id: row.id,
      buyer_id: row.buyer_id,
      profile_name: row.profile_name,
      order_amount: Number(row.order_amount ?? 0),
      contact_number: row.contact_number,
      order_number: row.order_number ?? null,
      order_link: row.order_link,
      order_id_screenshot_path: row.order_id_screenshot_path,
      signedScreenshotUrl,
      delivered_screenshot_path: row.delivered_screenshot_path ?? null,
      signedDeliveredUrl,
      live_review_screenshot_path: row.live_review_screenshot_path ?? null,
      signedLiveReviewUrl,
      live_review_link: row.live_review_link ?? null,
      seller_feedback_screenshot_path:
        row.seller_feedback_screenshot_path ?? null,
      signedSellerFeedbackUrl,
      phase2_submitted_at: row.phase2_submitted_at ?? null,
      status: row.status,
      submitted_at: row.submitted_at,
      approved_at: row.approved_at,
      completed_at: row.completed_at,
      rejected_phase:
        row.rejected_phase === 1 || row.rejected_phase === 2
          ? row.rejected_phase
          : null,
      rejected_at: row.rejected_at ?? null,
      rejection_note: row.rejection_note ?? null,
      is_paid: Boolean(row.is_paid),
      paid_at: row.paid_at ?? null,
      asin: row.asin_orders?.asin ?? "—",
      brand_name: row.brands?.name ?? "—",
      product_ordered_name: row.product_ordered?.name ?? "—",
      product_wanted_name: row.product_wanted?.name ?? "—",
      platform_label: row.platform?.label ?? "—",
      deal_type_label: row.deal_type?.label ?? "—",
      deliverables: row.deliverables ?? null,
      manager_label: row.manager?.label ?? "—",
    },
    error: null,
  };
}

export interface SubmitPhase2OrderInput {
  deliveredScreenshotPath: string;
  liveReviewScreenshotPath: string;
  liveReviewLink: string;
  sellerFeedbackScreenshotPath: string;
}

export async function submitPhase2Order(
  supabase: SupabaseClient,
  orderId: string,
  input: SubmitPhase2OrderInput
): Promise<{ phase2SubmittedAt: string | null; error: string | null }> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { phase2SubmittedAt: null, error: "Not authenticated." };
  }

  const phase2SubmittedAt = new Date().toISOString();
  const { data, error } = await supabase
    .from("orders")
    .update({
      delivered_screenshot_path: input.deliveredScreenshotPath,
      live_review_screenshot_path: input.liveReviewScreenshotPath,
      live_review_link: input.liveReviewLink.trim(),
      seller_feedback_screenshot_path: input.sellerFeedbackScreenshotPath,
      phase2_submitted_at: phase2SubmittedAt,
    })
    .eq("id", orderId)
    .eq("buyer_id", user.id)
    .eq("status", "approved")
    .select("id")
    .maybeSingle();

  if (error) {
    return { phase2SubmittedAt: null, error: error.message };
  }

  if (!data) {
    return {
      phase2SubmittedAt: null,
      error:
        "Phase 2 update affected 0 rows. Ensure the buyer UPDATE RLS policy exists on orders and status is approved.",
    };
  }

  return { phase2SubmittedAt, error: null };
}

export interface SubmitPhase1OrderInput {
  asinOrderId: string;
  brandId: string;
  productOrderedId: string;
  productWantedId: string;
  platformId: string;
  dealTypeId: string;
  managerId: string;
  profileName: string;
  orderAmount: number;
  contactNumber: string;
  orderLink: string;
  screenshotPath: string;
}

export async function submitPhase1Order(
  supabase: SupabaseClient,
  input: SubmitPhase1OrderInput
): Promise<{ result: SubmitPhase1OrderResult | null; error: string | null }> {
  const { data, error } = await supabase.rpc("submit_phase1_order", {
    p_asin_order_id: input.asinOrderId,
    p_brand_id: input.brandId,
    p_product_ordered_id: input.productOrderedId,
    p_product_wanted_id: input.productWantedId,
    p_platform_id: input.platformId,
    p_deal_type_id: input.dealTypeId,
    p_manager_id: input.managerId,
    p_profile_name: input.profileName.trim(),
    p_order_amount: input.orderAmount,
    p_contact_number: input.contactNumber.trim(),
    p_order_link: input.orderLink.trim(),
    p_screenshot_path: input.screenshotPath,
  });

  if (error) {
    if (error.message.toLowerCase().includes("already_submitted")) {
      return {
        result: { ok: false, reason: "already_submitted" },
        error: null,
      };
    }
    return { result: null, error: error.message };
  }

  return {
    result: (data ?? null) as SubmitPhase1OrderResult | null,
    error: null,
  };
}
