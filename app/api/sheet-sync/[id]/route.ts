import { NextResponse } from "next/server";
import { syncOrderToSheet } from "@/lib/sheet-sync";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthContext } from "@/lib/supabase/auth";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthContext();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: orderId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const event =
      typeof body?.event === "string" && body.event.trim()
        ? body.event.trim()
        : "updated";

    // Buyers can only trigger a sync for their own orders
    if (auth.role === "buyer") {
      const adminSupabase = createAdminClient();
      const { data: order } = await adminSupabase
        .from("orders")
        .select("buyer_id")
        .eq("id", orderId)
        .maybeSingle();

      if (!order || order.buyer_id !== auth.userId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    await syncOrderToSheet(orderId, event);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sheet sync failed." },
      { status: 500 }
    );
  }
}
