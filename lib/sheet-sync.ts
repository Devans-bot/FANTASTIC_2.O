import { pushOrderToSheet } from "./google-sheet";
import type { SheetRow } from "./sheet-rows";
import { createAdminClient } from "./supabase/server";

export type SheetSyncStatus = "pending" | "synced" | "failed";

export interface SyncOrderResult {
  ok: boolean;
  sheet_sync_status: Exclude<SheetSyncStatus, "pending">;
  error?: string;
}

export async function syncOrder(
  orderId: string,
  row: SheetRow
): Promise<SyncOrderResult> {
  const supabaseAdmin = createAdminClient();

  try {
    await pushOrderToSheet({ row });

    await supabaseAdmin
      .from("orders")
      .update({
        sheet_sync_status: "synced",
        sheet_synced_at: new Date().toISOString(),
        sheet_sync_error: null,
      })
      .eq("id", orderId);

    return { ok: true, sheet_sync_status: "synced" };
  } catch (err: unknown) {
    const rawMessage =
      err instanceof Error ? err.message : "Unknown Google Sheet sync error";
    const truncatedError = rawMessage.slice(0, 500);

    try {
      await supabaseAdmin
        .from("orders")
        .update({
          sheet_sync_status: "failed",
          sheet_sync_error: truncatedError,
        })
        .eq("id", orderId);
    } catch {
      // Never throw to caller even if status update fails
    }

    return {
      ok: false,
      sheet_sync_status: "failed",
      error: truncatedError,
    };
  }
}
