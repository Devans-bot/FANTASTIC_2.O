import type { SupabaseClient } from "@supabase/supabase-js";
import { deleteOrderScreenshot, getSignedScreenshotUrl } from "@/lib/storage";
import type {
  AdminOrderItem,
  AsinOrder,
  AsinOrderWithRelations,
  Brand,
  FormOption,
  FormOptionKind,
  OrderStatus,
  Product,
} from "@/types/db";

export interface SchemaBrandNode extends Brand {
  products: SchemaProductNode[];
}

export interface SchemaProductNode extends Product {
  asins: AsinOrder[];
}

export async function fetchAsinOrders(
  supabase: SupabaseClient
): Promise<{ data: AsinOrderWithRelations[]; error: string | null }> {
  const { data, error } = await supabase
    .from("asin_orders")
    .select(
      "id, asin, submission_limit, submission_count, is_hidden, created_at, products(id, name, is_hidden, brands(id, name, is_hidden))"
    )
    .order("created_at", { ascending: false });

  if (error) {
    return { data: [], error: error.message };
  }

  return {
    data: (data ?? []) as unknown as AsinOrderWithRelations[],
    error: null,
  };
}

export async function fetchBrands(
  supabase: SupabaseClient
): Promise<{ data: Brand[]; error: string | null }> {
  const { data, error } = await supabase
    .from("brands")
    .select("id, name, is_hidden, created_at")
    .order("name", { ascending: true });

  if (error) {
    return { data: [], error: error.message };
  }

  return { data: (data ?? []) as Brand[], error: null };
}

export async function fetchProducts(
  supabase: SupabaseClient,
  brandId?: string
): Promise<{ data: Product[]; error: string | null }> {
  let query = supabase
    .from("products")
    .select("id, brand_id, name, is_hidden, created_at")
    .order("name", { ascending: true });

  if (brandId) {
    query = query.eq("brand_id", brandId);
  }

  const { data, error } = await query;
  if (error) {
    return { data: [], error: error.message };
  }

  return { data: (data ?? []) as Product[], error: null };
}

export async function createBrand(
  supabase: SupabaseClient,
  name: string
): Promise<{ data: Brand | null; error: string | null }> {
  const trimmed = name.trim();
  if (!trimmed) {
    return { data: null, error: "Brand name cannot be empty." };
  }

  const { data, error } = await supabase
    .from("brands")
    .insert({ name: trimmed })
    .select("id, name, is_hidden, created_at")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Brand, error: null };
}

export async function renameBrand(
  supabase: SupabaseClient,
  id: string,
  name: string
): Promise<{ data: Brand | null; error: string | null }> {
  const trimmed = name.trim();
  if (!trimmed) {
    return { data: null, error: "Brand name cannot be empty." };
  }

  const { data, error } = await supabase
    .from("brands")
    .update({ name: trimmed })
    .eq("id", id)
    .select("id, name, is_hidden, created_at")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Brand, error: null };
}

export async function toggleBrandHidden(
  supabase: SupabaseClient,
  id: string,
  isHidden: boolean
): Promise<{ data: Brand | null; error: string | null }> {
  const { data, error } = await supabase
    .from("brands")
    .update({ is_hidden: isHidden })
    .eq("id", id)
    .select("id, name, is_hidden, created_at")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Brand, error: null };
}

export async function deleteBrand(
  supabase: SupabaseClient,
  id: string
): Promise<{ error: string | null }> {
  const { error } = await supabase.from("brands").delete().eq("id", id);
  if (error) {
    if (error.code === "23503") {
      return {
        error:
          "This item is used by existing orders and cannot be deleted. Hide it instead.",
      };
    }
    return { error: error.message };
  }
  return { error: null };
}

export async function createProduct(
  supabase: SupabaseClient,
  brandId: string,
  name: string
): Promise<{ data: Product | null; error: string | null }> {
  const trimmed = name.trim();
  if (!trimmed) {
    return { data: null, error: "Product name cannot be empty." };
  }

  const { data, error } = await supabase
    .from("products")
    .insert({ brand_id: brandId, name: trimmed })
    .select("id, brand_id, name, is_hidden, created_at")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Product, error: null };
}

export async function renameProduct(
  supabase: SupabaseClient,
  id: string,
  name: string
): Promise<{ data: Product | null; error: string | null }> {
  const trimmed = name.trim();
  if (!trimmed) {
    return { data: null, error: "Product name cannot be empty." };
  }

  const { data, error } = await supabase
    .from("products")
    .update({ name: trimmed })
    .eq("id", id)
    .select("id, brand_id, name, is_hidden, created_at")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Product, error: null };
}

export async function toggleProductHidden(
  supabase: SupabaseClient,
  id: string,
  isHidden: boolean
): Promise<{ data: Product | null; error: string | null }> {
  const { data, error } = await supabase
    .from("products")
    .update({ is_hidden: isHidden })
    .eq("id", id)
    .select("id, brand_id, name, is_hidden, created_at")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Product, error: null };
}

export async function deleteProduct(
  supabase: SupabaseClient,
  id: string
): Promise<{ error: string | null }> {
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) {
    if (error.code === "23503") {
      return {
        error:
          "This item is used by existing orders and cannot be deleted. Hide it instead.",
      };
    }
    return { error: error.message };
  }
  return { error: null };
}

export async function deleteAsinOrder(
  supabase: SupabaseClient,
  id: string
): Promise<{ error: string | null }> {
  const { error } = await supabase.from("asin_orders").delete().eq("id", id);
  if (error) {
    if (error.code === "23503") {
      return {
        error:
          "This item is used by existing orders and cannot be deleted. Hide it instead.",
      };
    }
    return { error: error.message };
  }
  return { error: null };
}

export async function checkAsinExists(
  supabase: SupabaseClient,
  asin: string
): Promise<{ exists: boolean; error: string | null }> {
  const normalized = asin.trim().toUpperCase();
  if (!normalized) {
    return { exists: false, error: null };
  }

  const { data, error } = await supabase
    .from("asin_orders")
    .select("id")
    .eq("asin", normalized)
    .maybeSingle();

  if (error) {
    return { exists: false, error: error.message };
  }

  return { exists: Boolean(data), error: null };
}

export async function createAsinOrder(
  supabase: SupabaseClient,
  input: {
    productId: string;
    asin: string;
    submissionLimit: number;
    createdBy: string;
  }
): Promise<{
  id: string | null;
  duplicateAsin: boolean;
  error: string | null;
}> {
  const normalizedAsin = input.asin.trim().toUpperCase();
  if (!normalizedAsin) {
    return { id: null, duplicateAsin: false, error: "ASIN is required." };
  }

  const { data, error } = await supabase
    .from("asin_orders")
    .insert({
      product_id: input.productId,
      asin: normalizedAsin,
      submission_limit: input.submissionLimit,
      created_by: input.createdBy,
    })
    .select("id")
    .single();

  if (error) {
    const isUniqueViolation =
      error.code === "23505" ||
      error.message.toLowerCase().includes("duplicate") ||
      error.message.toLowerCase().includes("unique");

    if (isUniqueViolation) {
      return {
        id: null,
        duplicateAsin: true,
        error: "This ASIN already exists, change it",
      };
    }

    return { id: null, duplicateAsin: false, error: error.message };
  }

  return { id: data?.id ?? null, duplicateAsin: false, error: null };
}

export async function fetchApprovedPhase1AsinIds(
  supabase: SupabaseClient
): Promise<string[]> {
  const { data } = await supabase
    .from("orders")
    .select("asin_order_id")
    .eq("status", "approved");

  return Array.from(
    new Set(
      ((data ?? []) as { asin_order_id: string | null }[])
        .map((r) => r.asin_order_id)
        .filter((id): id is string => Boolean(id))
    )
  );
}

export async function fetchPendingReviewCount(
  supabase: SupabaseClient
): Promise<number> {
  const [phase1Res, phase2Res] = await Promise.all([
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("status", "approved")
      .not("phase2_submitted_at", "is", null),
  ]);

  const phase1Count = phase1Res.count ?? 0;
  const phase2Count = phase2Res.error?.code === "42703" ? 0 : (phase2Res.count ?? 0);
  return phase1Count + phase2Count;
}

export interface FetchAdminOrdersOptions {
  includeBuyerContact?: boolean;
  isPaidFilter?: boolean;
}

export async function fetchAdminOrders(
  supabase: SupabaseClient,
  statusFilter?: OrderStatus,
  onlyPhase2Submitted = false,
  options: FetchAdminOrdersOptions = {}
): Promise<{ data: AdminOrderItem[]; error: string | null }> {
  const { includeBuyerContact = true, isPaidFilter } = options;

  const contactCol = includeBuyerContact ? "contact_number, " : "";
  const baseColumns = `id, buyer_id, profile_name, order_amount, ${contactCol}order_link, order_id_screenshot_path, status, submitted_at, approved_at, completed_at, asin_orders(asin), brands(name), product_ordered:products!product_ordered_id(name), product_wanted:products!product_wanted_id(name), platform:form_options!platform_id(label), deal_type:form_options!deal_type_id(label), manager:form_options!manager_id(label)`;
  const phase2Columns =
    "delivered_screenshot_path, live_review_screenshot_path, live_review_link, seller_feedback_screenshot_path, phase2_submitted_at";
  const paidExpiryColumns =
    "is_paid, paid_at, expires_at, rejected_phase, rejected_at, rejection_note, deliverables, order_number";

  let query = supabase
    .from("orders")
    .select(`${baseColumns}, ${phase2Columns}, ${paidExpiryColumns}`)
    .order("submitted_at", { ascending: false });

  if (statusFilter) {
    query = query.eq("status", statusFilter);
  }
  if (onlyPhase2Submitted) {
    query = query.not("phase2_submitted_at", "is", null);
  }
  if (typeof isPaidFilter === "boolean") {
    query = query.eq("is_paid", isPaidFilter);
  }

  let { data, error } = await query;

  // If 'rejected' enum value hasn't been added to DB yet, return empty cleanly
  if (error?.code === "22P02" && statusFilter === "rejected") {
    return { data: [], error: null };
  }

  // Fallback if rejected/paid/expiry or Phase 2 columns haven't been added to DB yet
  if (error?.code === "42703") {
    if (isPaidFilter === true || statusFilter === "rejected") {
      return { data: [], error: null };
    }
    let paidOnlyQuery = supabase
      .from("orders")
      .select(`${baseColumns}, ${phase2Columns}, is_paid, paid_at, expires_at`)
      .order("submitted_at", { ascending: false });
    if (statusFilter) {
      paidOnlyQuery = paidOnlyQuery.eq("status", statusFilter);
    }
    if (onlyPhase2Submitted) {
      paidOnlyQuery = paidOnlyQuery.not("phase2_submitted_at", "is", null);
    }
    if (typeof isPaidFilter === "boolean") {
      paidOnlyQuery = paidOnlyQuery.eq("is_paid", isPaidFilter);
    }
    const paidOnlyRes = await paidOnlyQuery;
    data = paidOnlyRes.data as any;
    error = paidOnlyRes.error;

    if (error?.code === "42703") {
      let fallbackQuery = supabase
        .from("orders")
        .select(`${baseColumns}, ${phase2Columns}`)
        .order("submitted_at", { ascending: false });
      if (statusFilter) {
        fallbackQuery = fallbackQuery.eq("status", statusFilter);
      }
      if (onlyPhase2Submitted) {
        fallbackQuery = fallbackQuery.not("phase2_submitted_at", "is", null);
      }
      const fallbackRes = await fallbackQuery;
      data = fallbackRes.data as any;
      error = fallbackRes.error;

      if (error?.code === "42703") {
        if (onlyPhase2Submitted) {
          return { data: [], error: null };
        }
        let baseFallback = supabase
          .from("orders")
          .select(baseColumns)
          .order("submitted_at", { ascending: false });
        if (statusFilter) {
          baseFallback = baseFallback.eq("status", statusFilter);
        }
        const baseRes = await baseFallback;
        data = baseRes.data as any;
        error = baseRes.error;
      }
    }
  }

  if (error) {
    return { data: [], error: error.message };
  }

  const rows = (data ?? []) as any[];
  const buyerIds = Array.from(
    new Set(rows.map((r) => r.buyer_id).filter(Boolean))
  );

  const profileMap = new Map<
    string,
    { full_name: string | null; email: string | null }
  >();

  if (buyerIds.length > 0) {
    const profileCols = includeBuyerContact
      ? "id, full_name, email"
      : "id, full_name";
    const { data: profiles } = await supabase
      .from("profiles")
      .select(profileCols)
      .in("id", buyerIds);

    for (const p of (profiles ?? []) as any[]) {
      profileMap.set(p.id, {
        full_name: p.full_name ?? null,
        email: includeBuyerContact ? (p.email ?? null) : null,
      });
    }
  }

  const mapped: AdminOrderItem[] = rows.map((row) => {
    const profile = profileMap.get(row.buyer_id);
    return {
      id: row.id,
      buyer_id: row.buyer_id,
      buyer_name: profile?.full_name ?? null,
      buyer_email: includeBuyerContact ? (profile?.email ?? null) : null,
      profile_name: row.profile_name,
      order_amount: Number(row.order_amount ?? 0),
      contact_number: includeBuyerContact ? (row.contact_number ?? null) : null,
      order_number: row.order_number ?? null,
      order_link: row.order_link,
      order_id_screenshot_path: row.order_id_screenshot_path,
      delivered_screenshot_path: row.delivered_screenshot_path ?? null,
      live_review_screenshot_path: row.live_review_screenshot_path ?? null,
      live_review_link: row.live_review_link ?? null,
      seller_feedback_screenshot_path:
        row.seller_feedback_screenshot_path ?? null,
      phase2_submitted_at: row.phase2_submitted_at ?? null,
      status: row.status,
      submitted_at: row.submitted_at,
      approved_at: row.approved_at ?? null,
      completed_at: row.completed_at ?? null,
      rejected_phase:
        row.rejected_phase === 1 || row.rejected_phase === 2
          ? row.rejected_phase
          : null,
      rejected_at: row.rejected_at ?? null,
      rejection_note: row.rejection_note ?? null,
      is_paid: Boolean(row.is_paid),
      paid_at: row.paid_at ?? null,
      expires_at: row.expires_at ?? null,
      asin: row.asin_orders?.asin ?? "—",
      brand_name: row.brands?.name ?? "—",
      product_ordered_name: row.product_ordered?.name ?? "—",
      product_wanted_name: row.product_wanted?.name ?? "—",
      platform_label: row.platform?.label ?? "—",
      deal_type_label: row.deal_type?.label ?? "—",
      deliverables: row.deliverables ?? null,
      manager_label: row.manager?.label ?? "—",
    };
  });

  return { data: mapped, error: null };
}

export async function fetchOrdersByAsinOrderId(
  supabase: SupabaseClient,
  asinOrderId: string,
  options: { includeBuyerContact?: boolean } = {}
): Promise<{ data: AdminOrderItem[]; error: string | null }> {
  const { includeBuyerContact = true } = options;
  const contactCol = includeBuyerContact ? "contact_number, " : "";
  const baseColumns = `id, buyer_id, profile_name, order_amount, ${contactCol}order_link, order_id_screenshot_path, status, submitted_at, approved_at, completed_at, asin_orders(asin), brands(name), product_ordered:products!product_ordered_id(name), product_wanted:products!product_wanted_id(name), platform:form_options!platform_id(label), deal_type:form_options!deal_type_id(label), manager:form_options!manager_id(label)`;
  const phase2Columns =
    "delivered_screenshot_path, live_review_screenshot_path, live_review_link, seller_feedback_screenshot_path, phase2_submitted_at";
  const paidExpiryColumns =
    "is_paid, paid_at, expires_at, rejected_phase, rejected_at, rejection_note, deliverables, order_number";

  let { data, error } = await supabase
    .from("orders")
    .select(`${baseColumns}, ${phase2Columns}, ${paidExpiryColumns}`)
    .eq("asin_order_id", asinOrderId)
    .order("submitted_at", { ascending: false });

  if (error?.code === "42703") {
    const fallbackRes = await supabase
      .from("orders")
      .select(`${baseColumns}, ${phase2Columns}`)
      .eq("asin_order_id", asinOrderId)
      .order("submitted_at", { ascending: false });
    data = fallbackRes.data as any;
    error = fallbackRes.error;

    if (error?.code === "42703") {
      const baseRes = await supabase
        .from("orders")
        .select(baseColumns)
        .eq("asin_order_id", asinOrderId)
        .order("submitted_at", { ascending: false });
      data = baseRes.data as any;
      error = baseRes.error;
    }
  }

  if (error) {
    return { data: [], error: error.message };
  }

  const rows = (data ?? []) as any[];
  const buyerIds = Array.from(
    new Set(rows.map((r) => r.buyer_id).filter(Boolean))
  );

  const profileMap = new Map<
    string,
    { full_name: string | null; email: string | null }
  >();

  if (buyerIds.length > 0) {
    const profileCols = includeBuyerContact
      ? "id, full_name, email"
      : "id, full_name";
    const { data: profiles } = await supabase
      .from("profiles")
      .select(profileCols)
      .in("id", buyerIds);

    for (const p of (profiles ?? []) as any[]) {
      profileMap.set(p.id, {
        full_name: p.full_name ?? null,
        email: includeBuyerContact ? (p.email ?? null) : null,
      });
    }
  }

  const mapped: AdminOrderItem[] = rows.map((row) => {
    const profile = profileMap.get(row.buyer_id);
    return {
      id: row.id,
      buyer_id: row.buyer_id,
      buyer_name: profile?.full_name ?? null,
      buyer_email: includeBuyerContact ? (profile?.email ?? null) : null,
      profile_name: row.profile_name,
      order_amount: Number(row.order_amount ?? 0),
      contact_number: includeBuyerContact ? (row.contact_number ?? null) : null,
      order_number: row.order_number ?? null,
      order_link: row.order_link,
      order_id_screenshot_path: row.order_id_screenshot_path,
      delivered_screenshot_path: row.delivered_screenshot_path ?? null,
      live_review_screenshot_path: row.live_review_screenshot_path ?? null,
      live_review_link: row.live_review_link ?? null,
      seller_feedback_screenshot_path:
        row.seller_feedback_screenshot_path ?? null,
      phase2_submitted_at: row.phase2_submitted_at ?? null,
      status: row.status,
      submitted_at: row.submitted_at,
      approved_at: row.approved_at ?? null,
      completed_at: row.completed_at ?? null,
      rejected_phase:
        row.rejected_phase === 1 || row.rejected_phase === 2
          ? row.rejected_phase
          : null,
      rejected_at: row.rejected_at ?? null,
      rejection_note: row.rejection_note ?? null,
      is_paid: Boolean(row.is_paid),
      paid_at: row.paid_at ?? null,
      expires_at: row.expires_at ?? null,
      asin: row.asin_orders?.asin ?? "—",
      brand_name: row.brands?.name ?? "—",
      product_ordered_name: row.product_ordered?.name ?? "—",
      product_wanted_name: row.product_wanted?.name ?? "—",
      platform_label: row.platform?.label ?? "—",
      deal_type_label: row.deal_type?.label ?? "—",
      deliverables: row.deliverables ?? null,
      manager_label: row.manager?.label ?? "—",
    };
  });

  return { data: mapped, error: null };
}

export async function getAdminOrderScreenshotUrl(
  supabase: SupabaseClient,
  path: string
): Promise<string | null> {
  return await getSignedScreenshotUrl(supabase, path);
}

export async function approvePhase1Order(
  supabase: SupabaseClient,
  orderId: string
): Promise<{ approvedAt: string | null; error: string | null }> {
  const approvedAt = new Date().toISOString();
  const { error } = await supabase
    .from("orders")
    .update({ status: "approved", approved_at: approvedAt })
    .eq("id", orderId);

  if (error) {
    return { approvedAt: null, error: error.message };
  }
  return { approvedAt, error: null };
}

export async function completeOrder(
  _supabase: SupabaseClient,
  orderId: string
): Promise<{
  completedAt: string | null;
  expiresAt: string | null;
  emailSent?: boolean;
  error: string | null;
}> {
  try {
    const res = await fetch(`/api/orders/${orderId}/complete`, {
      method: "POST",
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        completedAt: null,
        expiresAt: null,
        error: json.error ?? "Failed to complete order.",
      };
    }
    return {
      completedAt: json.completedAt ?? new Date().toISOString(),
      expiresAt: json.expiresAt ?? null,
      emailSent: Boolean(json.emailSent),
      error: null,
    };
  } catch {
    return {
      completedAt: null,
      expiresAt: null,
      error: "Network error while completing order.",
    };
  }
}

export async function markOrderPaid(
  supabase: SupabaseClient,
  orderId: string
): Promise<{ paidAt: string | null; error: string | null }> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const paidAt = new Date().toISOString();
  const { error } = await supabase
    .from("orders")
    .update({
      is_paid: true,
      paid_at: paidAt,
      paid_by: user?.id ?? null,
    })
    .eq("id", orderId)
    .eq("status", "completed")
    .eq("is_paid", false);

  if (error) {
    return { paidAt: null, error: error.message };
  }
  return { paidAt, error: null };
}

export async function rejectAndDeleteOrder(
  _supabase: SupabaseClient,
  orderId: string,
  _screenshotPath: string,
  _rejectedPhase: 1 | 2 = 1,
  rejectionNote = ""
): Promise<{ error: string | null }> {
  try {
    const res = await fetch(`/api/orders/${orderId}/reject`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rejectionNote }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { error: json.error ?? "Failed to reject order." };
    }
    return { error: null };
  } catch {
    return { error: "Network error while rejecting order." };
  }
}

export async function fetchSchemaHierarchy(
  supabase: SupabaseClient
): Promise<{ data: SchemaBrandNode[]; error: string | null }> {
  const [brandsRes, productsRes, asinsRes] = await Promise.all([
    supabase
      .from("brands")
      .select("id, name, is_hidden, created_at")
      .order("name", { ascending: true }),
    supabase
      .from("products")
      .select("id, brand_id, name, is_hidden, created_at")
      .order("name", { ascending: true }),
    supabase
      .from("asin_orders")
      .select(
        "id, product_id, asin, submission_limit, submission_count, is_hidden, created_by, created_at"
      )
      .order("asin", { ascending: true }),
  ]);

  const error =
    brandsRes.error?.message ||
    productsRes.error?.message ||
    asinsRes.error?.message ||
    null;

  if (error) {
    return { data: [], error };
  }

  const brands = (brandsRes.data ?? []) as Brand[];
  const products = (productsRes.data ?? []) as Product[];
  const asins = (asinsRes.data ?? []) as AsinOrder[];

  const asinsByProduct = new Map<string, AsinOrder[]>();
  for (const a of asins) {
    const list = asinsByProduct.get(a.product_id) ?? [];
    list.push(a);
    asinsByProduct.set(a.product_id, list);
  }

  const productsByBrand = new Map<string, SchemaProductNode[]>();
  for (const p of products) {
    const list = productsByBrand.get(p.brand_id) ?? [];
    list.push({
      ...p,
      asins: asinsByProduct.get(p.id) ?? [],
    });
    productsByBrand.set(p.brand_id, list);
  }

  const tree: SchemaBrandNode[] = brands.map((b) => ({
    ...b,
    products: productsByBrand.get(b.id) ?? [],
  }));

  return { data: tree, error: null };
}

export async function renameAsinOrder(
  supabase: SupabaseClient,
  id: string,
  asin: string
): Promise<{ data: AsinOrder | null; duplicateAsin: boolean; error: string | null }> {
  const normalized = asin.trim().toUpperCase();
  if (!normalized) {
    return { data: null, duplicateAsin: false, error: "ASIN is required." };
  }

  const { data, error } = await supabase
    .from("asin_orders")
    .update({ asin: normalized })
    .eq("id", id)
    .select(
      "id, product_id, asin, submission_limit, submission_count, is_hidden, created_by, created_at"
    )
    .single();

  if (error) {
    const isUnique =
      error.code === "23505" ||
      error.message.toLowerCase().includes("duplicate") ||
      error.message.toLowerCase().includes("unique");
    if (isUnique) {
      return {
        data: null,
        duplicateAsin: true,
        error: "Already exists",
      };
    }
    return { data: null, duplicateAsin: false, error: error.message };
  }

  return { data: data as AsinOrder, duplicateAsin: false, error: null };
}

export async function toggleAsinOrderHidden(
  supabase: SupabaseClient,
  id: string,
  isHidden: boolean
): Promise<{ data: AsinOrder | null; error: string | null }> {
  const { data, error } = await supabase
    .from("asin_orders")
    .update({ is_hidden: isHidden })
    .eq("id", id)
    .select(
      "id, product_id, asin, submission_limit, submission_count, is_hidden, created_by, created_at"
    )
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as AsinOrder, error: null };
}

// ============================================================================
// Managers (form_options where kind = 'manager')
// ============================================================================

export interface ManagerWithCount extends FormOption {
  order_count: number;
}

export async function fetchManagers(
  supabase: SupabaseClient
): Promise<{ data: ManagerWithCount[]; error: string | null }> {
  const [optionsRes, ordersRes] = await Promise.all([
    supabase
      .from("form_options")
      .select("id, kind, label, is_hidden, sort_order")
      .eq("kind", "manager")
      .order("sort_order", { ascending: true })
      .order("label", { ascending: true }),
    supabase.from("orders").select("manager_id"),
  ]);

  if (optionsRes.error) {
    return { data: [], error: optionsRes.error.message };
  }

  const countMap = new Map<string, number>();
  for (const row of (ordersRes.data ?? []) as { manager_id: string | null }[]) {
    if (row.manager_id) {
      countMap.set(row.manager_id, (countMap.get(row.manager_id) ?? 0) + 1);
    }
  }

  const managers: ManagerWithCount[] = ((optionsRes.data ?? []) as FormOption[]).map(
    (opt) => ({
      ...opt,
      order_count: countMap.get(opt.id) ?? 0,
    })
  );

  return { data: managers, error: null };
}

function generateUniqueManagerCode(existingLabels: string[]): string {
  const usedCodes = new Set<string>();
  for (const label of existingLabels) {
    const match = label.match(/\bMN(\d+)\b/i);
    if (match) {
      usedCodes.add(`MN${match[1]}`);
    }
  }

  // Try random 2-digit codes MN10..MN99 first
  for (let attempt = 0; attempt < 200; attempt++) {
    const num = Math.floor(10 + Math.random() * 90);
    const code = `MN${num}`;
    if (!usedCodes.has(code)) {
      return code;
    }
  }

  // Fallback to 3-digit code if all 90 two-digit codes are taken
  for (let attempt = 0; attempt < 500; attempt++) {
    const num = Math.floor(100 + Math.random() * 900);
    const code = `MN${num}`;
    if (!usedCodes.has(code)) {
      return code;
    }
  }

  return `MN${Date.now().toString().slice(-4)}`;
}

export async function createManager(
  supabase: SupabaseClient,
  name: string,
  existingManagers: FormOption[]
): Promise<{ data: ManagerWithCount | null; error: string | null }> {
  const trimmed = name.trim();
  if (!trimmed) {
    return { data: null, error: "Manager name cannot be empty." };
  }

  const code = generateUniqueManagerCode(existingManagers.map((m) => m.label));
  const label = `${trimmed} - ${code}`;
  const maxSort = existingManagers.reduce(
    (max, m) => Math.max(max, m.sort_order ?? 0),
    0
  );

  const { data, error } = await supabase
    .from("form_options")
    .insert({
      kind: "manager",
      label,
      is_hidden: false,
      sort_order: maxSort + 1,
    })
    .select("id, kind, label, is_hidden, sort_order")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return {
    data: { ...(data as FormOption), order_count: 0 },
    error: null,
  };
}

export async function removeManager(
  supabase: SupabaseClient,
  id: string
): Promise<{ mode: "deleted" | "hidden" | null; error: string | null }> {
  const { error } = await supabase.from("form_options").delete().eq("id", id);

  if (!error) {
    return { mode: "deleted", error: null };
  }

  // If referenced by existing orders (FK violation 23503), hide from buyer dropdown instead
  if (error.code === "23503") {
    const { error: hideErr } = await supabase
      .from("form_options")
      .update({ is_hidden: true })
      .eq("id", id);

    if (hideErr) {
      return { mode: null, error: hideErr.message };
    }
    return { mode: "hidden", error: null };
  }

  return { mode: null, error: error.message };
}

export async function restoreManager(
  supabase: SupabaseClient,
  id: string
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("form_options")
    .update({ is_hidden: false })
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }
  return { error: null };
}

export async function fetchAllFormOptions(
  supabase: SupabaseClient
): Promise<{ data: FormOption[]; error: string | null }> {
  const { data, error } = await supabase
    .from("form_options")
    .select("id, kind, label, is_hidden, sort_order")
    .in("kind", ["manager", "deal_type", "platform"])
    .order("sort_order", { ascending: true })
    .order("label", { ascending: true });

  if (error) {
    return { data: [], error: error.message };
  }
  return { data: (data ?? []) as FormOption[], error: null };
}

export async function createFormOption(
  supabase: SupabaseClient,
  kind: FormOptionKind,
  label: string,
  existingOfKind: FormOption[]
): Promise<{ data: FormOption | null; error: string | null }> {
  const trimmed = label.trim();
  if (!trimmed) {
    return { data: null, error: "Option name cannot be empty." };
  }

  const finalLabel =
    kind === "manager"
      ? `${trimmed} - ${generateUniqueManagerCode(existingOfKind.map((o) => o.label))}`
      : trimmed;

  const duplicate = existingOfKind.some(
    (o) => o.label.trim().toLowerCase() === finalLabel.toLowerCase()
  );
  if (duplicate) {
    return { data: null, error: "This option already exists." };
  }

  const maxSort = existingOfKind.reduce(
    (max, o) => Math.max(max, o.sort_order ?? 0),
    0
  );

  const { data, error } = await supabase
    .from("form_options")
    .insert({
      kind,
      label: finalLabel,
      is_hidden: false,
      sort_order: maxSort + 1,
    })
    .select("id, kind, label, is_hidden, sort_order")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as FormOption, error: null };
}

export async function toggleFormOptionHidden(
  supabase: SupabaseClient,
  id: string,
  isHidden: boolean
): Promise<{ data: FormOption | null; error: string | null }> {
  const { data, error } = await supabase
    .from("form_options")
    .update({ is_hidden: isHidden })
    .eq("id", id)
    .select("id, kind, label, is_hidden, sort_order")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }
  return { data: data as FormOption, error: null };
}

export async function deleteFormOption(
  supabase: SupabaseClient,
  id: string
): Promise<{ mode: "deleted" | "hidden" | null; error: string | null }> {
  const { error } = await supabase.from("form_options").delete().eq("id", id);

  if (!error) {
    return { mode: "deleted", error: null };
  }

  if (error.code === "23503") {
    const { error: hideErr } = await supabase
      .from("form_options")
      .update({ is_hidden: true })
      .eq("id", id);

    if (hideErr) {
      return { mode: null, error: hideErr.message };
    }
    return { mode: "hidden", error: null };
  }

  return { mode: null, error: error.message };
}

export async function fetchOrdersByManagerId(
  supabase: SupabaseClient,
  managerId: string,
  options: { includeBuyerContact?: boolean } = {}
): Promise<{ data: AdminOrderItem[]; error: string | null }> {
  const { includeBuyerContact = true } = options;
  const contactCol = includeBuyerContact ? "contact_number, " : "";
  const baseColumns = `id, buyer_id, profile_name, order_amount, ${contactCol}order_link, order_id_screenshot_path, status, submitted_at, approved_at, completed_at, asin_orders(asin), brands(name), product_ordered:products!product_ordered_id(name), product_wanted:products!product_wanted_id(name), platform:form_options!platform_id(label), deal_type:form_options!deal_type_id(label), manager:form_options!manager_id(label)`;
  const phase2Columns =
    "delivered_screenshot_path, live_review_screenshot_path, live_review_link, seller_feedback_screenshot_path, phase2_submitted_at";
  const paidExpiryColumns =
    "is_paid, paid_at, expires_at, rejected_phase, rejected_at, rejection_note, deliverables, order_number";

  let { data, error } = await supabase
    .from("orders")
    .select(`${baseColumns}, ${phase2Columns}, ${paidExpiryColumns}`)
    .eq("manager_id", managerId)
    .order("submitted_at", { ascending: false });

  if (error?.code === "42703") {
    const fallbackRes = await supabase
      .from("orders")
      .select(`${baseColumns}, ${phase2Columns}`)
      .eq("manager_id", managerId)
      .order("submitted_at", { ascending: false });
    data = fallbackRes.data as any;
    error = fallbackRes.error;
  }

  if (error) {
    return { data: [], error: error.message };
  }

  const rows = (data ?? []) as any[];
  const buyerIds = Array.from(
    new Set(rows.map((r) => r.buyer_id).filter(Boolean))
  );

  const profileMap = new Map<
    string,
    { full_name: string | null; email: string | null }
  >();

  if (buyerIds.length > 0) {
    const profileCols = includeBuyerContact
      ? "id, full_name, email"
      : "id, full_name";
    const { data: profiles } = await supabase
      .from("profiles")
      .select(profileCols)
      .in("id", buyerIds);

    for (const p of (profiles ?? []) as any[]) {
      profileMap.set(p.id, {
        full_name: p.full_name ?? null,
        email: includeBuyerContact ? (p.email ?? null) : null,
      });
    }
  }

  const mapped: AdminOrderItem[] = rows.map((row) => {
    const profile = profileMap.get(row.buyer_id);
    return {
      id: row.id,
      buyer_id: row.buyer_id,
      buyer_name: profile?.full_name ?? null,
      buyer_email: includeBuyerContact ? (profile?.email ?? null) : null,
      profile_name: row.profile_name,
      order_amount: Number(row.order_amount ?? 0),
      contact_number: includeBuyerContact ? (row.contact_number ?? null) : null,
      order_number: row.order_number ?? null,
      order_link: row.order_link,
      order_id_screenshot_path: row.order_id_screenshot_path,
      delivered_screenshot_path: row.delivered_screenshot_path ?? null,
      live_review_screenshot_path: row.live_review_screenshot_path ?? null,
      live_review_link: row.live_review_link ?? null,
      seller_feedback_screenshot_path:
        row.seller_feedback_screenshot_path ?? null,
      phase2_submitted_at: row.phase2_submitted_at ?? null,
      status: row.status,
      submitted_at: row.submitted_at,
      approved_at: row.approved_at ?? null,
      completed_at: row.completed_at ?? null,
      rejected_phase:
        row.rejected_phase === 1 || row.rejected_phase === 2
          ? row.rejected_phase
          : null,
      rejected_at: row.rejected_at ?? null,
      rejection_note: row.rejection_note ?? null,
      is_paid: Boolean(row.is_paid),
      paid_at: row.paid_at ?? null,
      expires_at: row.expires_at ?? null,
      asin: row.asin_orders?.asin ?? "—",
      brand_name: row.brands?.name ?? "—",
      product_ordered_name: row.product_ordered?.name ?? "—",
      product_wanted_name: row.product_wanted?.name ?? "—",
      platform_label: row.platform?.label ?? "—",
      deal_type_label: row.deal_type?.label ?? "—",
      deliverables: row.deliverables ?? null,
      manager_label: row.manager?.label ?? "—",
    };
  });

  return { data: mapped, error: null };
}
