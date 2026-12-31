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

    const adminSupabase = createAdminClient();
    const { error } = await adminSupabase
      .from("orders")
      .update({ deliverables })
      .eq("id", orderId)
      .eq("buyer_id", auth.userId);

    if (error && error.code !== "42703" && error.code !== "PGRST204") {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to save deliverables.",
      },
      { status: 500 }
    );
  }
}
