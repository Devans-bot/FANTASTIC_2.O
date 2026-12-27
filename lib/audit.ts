import type { SupabaseClient } from "@supabase/supabase-js";
import type { ActivityAction, StaffRole } from "@/types/db";

export interface LogActivityInput {
  action: ActivityAction;
  orderId?: string | null;
  asin?: string | null;
  brandName?: string | null;
  productName?: string | null;
  orderAmount?: number | null;
  details?: string | null;
  actor?: {
    id: string;
    email: string | null;
    name: string | null;
    role: StaffRole;
  };
}

/**
 * Best-effort audit logger for staff actions. Never throws or blocks
 * the primary user action if the activity_logs table is not yet migrated.
 */
export async function logStaffActivity(
  supabase: SupabaseClient,
  input: LogActivityInput
): Promise<void> {
  try {
    let actor = input.actor;

    if (!actor) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("email, full_name, role")
        .eq("id", user.id)
        .maybeSingle();

      const role: StaffRole =
        profile?.role === "employee" ? "employee" : "admin";

      actor = {
        id: user.id,
        email: profile?.email ?? user.email ?? null,
        name: profile?.full_name?.trim() || null,
        role,
      };
    }

    await supabase.from("activity_logs").insert({
      actor_id: actor.id,
      actor_email: actor.email,
      actor_name: actor.name,
      actor_role: actor.role,
      action: input.action,
      order_id: input.orderId ?? null,
      asin: input.asin ?? null,
      brand_name: input.brandName ?? null,
      product_name: input.productName ?? null,
      order_amount:
        typeof input.orderAmount === "number" ? input.orderAmount : null,
      details: input.details ?? null,
    });
  } catch {
    // Non-blocking audit logging
  }
}
