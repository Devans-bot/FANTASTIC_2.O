import type { SupabaseClient } from "@supabase/supabase-js";
import type { BuyerLogEventType } from "@/types/db";

export interface LogBuyerEventInput {
  eventType: BuyerLogEventType;
  buyerId?: string | null;
  buyerName?: string | null;
  buyerEmail?: string | null;
  orderId?: string | null;
  asin?: string | null;
  brandName?: string | null;
  productName?: string | null;
  orderAmount?: number | null;
  details?: string | null;
}

/**
 * Best-effort event logger for buyer lifecycle events (shown in Admin -> Buyers Log).
 * Never throws or blocks the primary action if buyer_logs has not been migrated yet.
 */
export async function logBuyerEvent(
  supabase: SupabaseClient,
  input: LogBuyerEventInput
): Promise<void> {
  try {
    let buyerId = input.buyerId ?? null;
    let buyerName = input.buyerName ?? null;
    let buyerEmail = input.buyerEmail ?? null;

    if (!buyerId) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        buyerId = user.id;
        buyerEmail = buyerEmail ?? user.email ?? null;
      }
    }

    if (buyerId && (!buyerName || !buyerEmail)) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, email")
        .eq("id", buyerId)
        .maybeSingle();
      if (profile) {
        buyerName = buyerName || profile.full_name || null;
        buyerEmail = buyerEmail || profile.email || null;
      }
    }

    await supabase.from("buyer_logs").insert({
      buyer_id: buyerId,
      buyer_name: buyerName,
      buyer_email: buyerEmail,
      event_type: input.eventType,
      order_id: input.orderId ?? null,
      asin: input.asin ?? null,
      brand_name: input.brandName ?? null,
      product_name: input.productName ?? null,
      order_amount:
        typeof input.orderAmount === "number" ? input.orderAmount : null,
      details: input.details ?? null,
    });
  } catch {
    // Non-blocking buyer log
  }
}
