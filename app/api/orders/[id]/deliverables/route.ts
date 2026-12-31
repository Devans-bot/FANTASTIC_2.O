import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthContext } from "@/lib/supabase/auth";

const ALLOWED_DELIVERABLES = ["Review", "Rating", "Only Order"] as const;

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
    const deliverables =
      typeof body?.deliverables === "string" ? body.deliverables.trim() : "";
    const orderNumber =
      typeof body?.orderNumber === "string" ? body.orderNumber.trim() : "";

    const updates: Record<string, string> = {};

    if (deliverables) {
      if (
        !ALLOWED_DELIVERABLES.includes(
          deliverables as (typeof ALLOWED_DELIVERABLES)[number]
        )
      ) {
        return NextResponse.json(
          { error: "Invalid deliverables value." },
          { status: 400 }
        );
      }
      updates.deliverables = deliverables;
    }

    if (orderNumber) {
      updates.order_number = orderNumber;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ ok: true });
    }

    const adminSupabase = createAdminClient();
    let { error } = await adminSupabase
      .from("orders")
      .update(updates)
      .eq("id", orderId)
      .eq("buyer_id", auth.userId);

    // Fallback if order_number column hasn't been added yet
    if (
      (error?.code === "42703" || error?.code === "PGRST204") &&
      updates.deliverables
    ) {
      const fallback = await adminSupabase
        .from("orders")
        .update({ deliverables: updates.deliverables })
        .eq("id", orderId)
        .eq("buyer_id", auth.userId);
      error = fallback.error;
    }

    if (error && error.code !== "42703" && error.code !== "PGRST204") {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to save order metadata.",
      },
      { status: 500 }
    );
  }
}
