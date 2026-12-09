import type { SupabaseClient } from "@supabase/supabase-js";
import { deleteOrderScreenshot, getSignedScreenshotUrl } from "@/lib/storage";
import type {
  AdminOrderItem,
  AsinOrder,
  AsinOrderWithRelations,
  Brand,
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

export async function fetchAdminOrders(
  supabase: SupabaseClient,
  statusFilter?: OrderStatus,
  onlyPhase2Submitted = false
): Promise<{ data: AdminOrderItem[]; error: string | null }> {
  const baseColumns =
    "id, buyer_id, profile_name, order_amount, contact_number, order_link, order_id_screenshot_path, status, submitted_at, approved_at, completed_at, asin_orders(asin), brands(name), product_ordered:products!product_ordered_id(name), product_wanted:products!product_wanted_id(name), platform:form_options!platform_id(label), deal_type:form_options!deal_type_id(label), manager:form_options!manager_id(label)";
  const phase2Columns =
    "delivered_screenshot_path, live_review_screenshot_path, live_review_link, seller_feedback_screenshot_path, phase2_submitted_at";

  let query = supabase
    .from("orders")
    .select(`${baseColumns}, ${phase2Columns}`)
    .order("submitted_at", { ascending: false });

  if (statusFilter) {
    query = query.eq("status", statusFilter);
  }
  if (onlyPhase2Submitted) {
    query = query.not("phase2_submitted_at", "is", null);
  }

  let { data, error } = await query;

  // Fallback to Phase 1-only columns if Phase 2 columns haven't been added to DB yet
  if (error?.code === "42703") {
    if (onlyPhase2Submitted) {
      return { data: [], error: null };
    }
    let fallbackQuery = supabase
      .from("orders")
      .select(baseColumns)
      .order("submitted_at", { ascending: false });
    if (statusFilter) {
      fallbackQuery = fallbackQuery.eq("status", statusFilter);
    }
    const fallbackRes = await fallbackQuery;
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
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, email")
      .in("id", buyerIds);

    for (const p of (profiles ?? []) as any[]) {
      profileMap.set(p.id, {
        full_name: p.full_name ?? null,
        email: p.email ?? null,
      });
    }
  }

  const mapped: AdminOrderItem[] = rows.map((row) => {
    const profile = profileMap.get(row.buyer_id);
    return {
      id: row.id,
      buyer_id: row.buyer_id,
      buyer_name: profile?.full_name ?? null,
      buyer_email: profile?.email ?? null,
      profile_name: row.profile_name,
      order_amount: Number(row.order_amount ?? 0),
      contact_number: row.contact_number,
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
      asin: row.asin_orders?.asin ?? "—",
      brand_name: row.brands?.name ?? "—",
      product_ordered_name: row.product_ordered?.name ?? "—",
      product_wanted_name: row.product_wanted?.name ?? "—",
      platform_label: row.platform?.label ?? "—",
      deal_type_label: row.deal_type?.label ?? "—",
      manager_label: row.manager?.label ?? "—",
    };
  });

  return { data: mapped, error: null };
}

export async function fetchOrdersByAsinOrderId(
  supabase: SupabaseClient,
  asinOrderId: string
): Promise<{ data: AdminOrderItem[]; error: string | null }> {
  const baseColumns =
    "id, buyer_id, profile_name, order_amount, contact_number, order_link, order_id_screenshot_path, status, submitted_at, approved_at, completed_at, asin_orders(asin), brands(name), product_ordered:products!product_ordered_id(name), product_wanted:products!product_wanted_id(name), platform:form_options!platform_id(label), deal_type:form_options!deal_type_id(label), manager:form_options!manager_id(label)";
  const phase2Columns =
    "delivered_screenshot_path, live_review_screenshot_path, live_review_link, seller_feedback_screenshot_path, phase2_submitted_at";

  let { data, error } = await supabase
    .from("orders")
    .select(`${baseColumns}, ${phase2Columns}`)
    .eq("asin_order_id", asinOrderId)
    .order("submitted_at", { ascending: false });

  if (error?.code === "42703") {
    const fallbackRes = await supabase
      .from("orders")
      .select(baseColumns)
      .eq("asin_order_id", asinOrderId)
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
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, email")
      .in("id", buyerIds);

    for (const p of (profiles ?? []) as any[]) {
      profileMap.set(p.id, {
        full_name: p.full_name ?? null,
        email: p.email ?? null,
      });
    }
  }

  const mapped: AdminOrderItem[] = rows.map((row) => {
    const profile = profileMap.get(row.buyer_id);
    return {
      id: row.id,
      buyer_id: row.buyer_id,
      buyer_name: profile?.full_name ?? null,
      buyer_email: profile?.email ?? null,
      profile_name: row.profile_name,
      order_amount: Number(row.order_amount ?? 0),
      contact_number: row.contact_number,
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
      asin: row.asin_orders?.asin ?? "—",
      brand_name: row.brands?.name ?? "—",
      product_ordered_name: row.product_ordered?.name ?? "—",
      product_wanted_name: row.product_wanted?.name ?? "—",
      platform_label: row.platform?.label ?? "—",
      deal_type_label: row.deal_type?.label ?? "—",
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
  supabase: SupabaseClient,
  orderId: string
): Promise<{ completedAt: string | null; error: string | null }> {
  const completedAt = new Date().toISOString();
  const { error } = await supabase
    .from("orders")
    .update({ status: "completed", completed_at: completedAt })
    .eq("id", orderId);

  if (error) {
    return { completedAt: null, error: error.message };
  }
  return { completedAt, error: null };
}

export async function rejectAndDeleteOrder(
  supabase: SupabaseClient,
  orderId: string,
  screenshotPath: string
): Promise<{ error: string | null }> {
  const { error } = await supabase.from("orders").delete().eq("id", orderId);
  if (error) {
    return { error: error.message };
  }

  if (screenshotPath) {
    await deleteOrderScreenshot(supabase, screenshotPath);
  }
  return { error: null };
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
