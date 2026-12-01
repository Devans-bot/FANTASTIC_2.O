import { NextResponse } from "next/server";
import { buildFullRow } from "@/lib/sheet-rows";
import { syncOrder } from "@/lib/sheet-sync";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isAdminUser } from "@/lib/auth";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!isAdminUser(user)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const supabaseAdmin = createAdminClient();

    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .select("*")
      .eq("id", id)
      .single();

    if (orderError || !order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const row = buildFullRow(order);
    const result = await syncOrder(order.id, row);

    return NextResponse.json({
      ok: result.ok,
      sheet_sync_status: result.sheet_sync_status,
      ...(result.error ? { error: result.error } : {}),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
