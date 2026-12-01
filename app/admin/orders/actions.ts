"use server";

import { buildStatusRow } from "@/lib/sheet-rows";
import { syncOrder } from "@/lib/sheet-sync";
import { createClient } from "@/lib/supabase/server";
import { isAdminUser } from "@/lib/auth";

export async function updateOrderStatus(
  orderId: string,
  newStatus: "approved" | "rejected"
) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!isAdminUser(user)) {
    return { error: "Unauthorized" };
  }

  const { error } = await supabase
    .from("orders")
    .update({
      status: newStatus,
      updated_at: new Date().toISOString(),
    })
    .eq("id", orderId);

  if (error) {
    return { error: error.message };
  }

  const syncResult = await syncOrder(orderId, buildStatusRow(orderId, newStatus));

  return {
    success: true,
    sheet_sync_status: syncResult.sheet_sync_status,
    sheet_sync_error: syncResult.error ?? null,
  };
}
