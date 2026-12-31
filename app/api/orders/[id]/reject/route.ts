import { NextResponse } from "next/server";
import { logStaffActivity } from "@/lib/audit";
import { logBuyerEvent } from "@/lib/buyer-log";
import { syncOrderToSheet } from "@/lib/sheet-sync";
import { isEmailConfigured, sendOrderRejectedEmail } from "@/lib/email";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthContext } from "@/lib/supabase/auth";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthContext();
    if (!auth || (auth.role !== "admin" && auth.role !== "employee")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: orderId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const rejectionNote =
      typeof body?.rejectionNote === "string" ? body.rejectionNote.trim() : "";

    if (!orderId) {
      return NextResponse.json({ error: "Missing order ID." }, { status: 400 });
    }

    if (!rejectionNote) {
      return NextResponse.json(
        { error: "Please enter a rejection note before rejecting this order." },
        { status: 400 }
      );
    }

    const adminSupabase = createAdminClient();

    const { data: orderRow, error: fetchError } = await adminSupabase
      .from("orders")
      .select(
        "id, buyer_id, order_amount, status, asin_orders(asin), brands(name), product_wanted:products!product_wanted_id(name)"
      )
      .eq("id", orderId)
      .maybeSingle();

    if (fetchError || !orderRow) {
      return NextResponse.json(
        { error: fetchError?.message ?? "Order not found." },
        { status: 404 }
      );
    }

    const rejectedPhase: 1 | 2 =
      (orderRow as any).status === "approved" ? 2 : 1;
    const rejectedAt = new Date().toISOString();

    let updateRes = await adminSupabase
      .from("orders")
      .update({
        status: "rejected",
        rejected_phase: rejectedPhase,
        rejected_at: rejectedAt,
        rejection_note: rejectionNote,
      })
      .eq("id", orderId);

    // Fallback if rejection_note column hasn't been added to DB / schema cache yet
    if (
      updateRes.error?.code === "42703" ||
      updateRes.error?.code === "PGRST204"
    ) {
      updateRes = await adminSupabase
        .from("orders")
        .update({
          status: "rejected",
          rejected_phase: rejectedPhase,
          rejected_at: rejectedAt,
        })
        .eq("id", orderId);
    }

    if (updateRes.error) {
      return NextResponse.json(
        { error: updateRes.error.message },
        { status: 500 }
      );
    }

    const asin = (orderRow as any).asin_orders?.asin ?? "—";
    const brandName = (orderRow as any).brands?.name ?? "—";
    const productName = (orderRow as any).product_wanted?.name ?? "—";

    await logStaffActivity(adminSupabase, {
      action: "reject_order",
      orderId,
      asin,
      brandName,
      productName,
      orderAmount: Number((orderRow as any).order_amount ?? 0),
      details: `Phase ${rejectedPhase} Rejected: ${rejectionNote}`,
      actor: {
        id: auth.userId,
        email: auth.email || null,
        name: auth.fullName,
        role: auth.role === "employee" ? "employee" : "admin",
      },
    });

    // Send rejection alert email with note to buyer (server-side, works for both Admin & Employee)
    let emailSent = false;
    let emailWarning: string | null = null;

    const { data: buyerProfile } = await adminSupabase
      .from("profiles")
      .select("email, full_name")
      .eq("id", (orderRow as any).buyer_id)
      .maybeSingle();

    let buyerEmail = buyerProfile?.email ?? null;
    if (!buyerEmail) {
      const { data: authUser } = await adminSupabase.auth.admin.getUserById(
        (orderRow as any).buyer_id
      );
      buyerEmail = authUser?.user?.email ?? null;
    }

    await logBuyerEvent(adminSupabase, {
      eventType: "order_rejected",
      buyerId: (orderRow as any).buyer_id,
      buyerName: buyerProfile?.full_name ?? null,
      buyerEmail,
      orderId,
      asin,
      brandName,
      productName,
      orderAmount: Number((orderRow as any).order_amount ?? 0),
      details: `Phase ${rejectedPhase} Rejected: ${rejectionNote}`,
    });

    if (buyerEmail && isEmailConfigured()) {
      const emailRes = await sendOrderRejectedEmail({
        toEmail: buyerEmail,
        buyerName: buyerProfile?.full_name ?? null,
        orderId,
        asin,
        brandName,
        productName,
        rejectedPhase,
        rejectionNote,
      });
      emailSent = emailRes.ok;
      if (!emailRes.ok) {
        emailWarning = emailRes.error;
      }
    } else if (!isEmailConfigured()) {
      emailWarning = "Email provider is not configured; email skipped.";
    }

    await syncOrderToSheet(orderId, "rejected");

    return NextResponse.json({
      ok: true,
      rejectedPhase,
      rejectedAt,
      rejectionNote,
      emailSent,
      emailWarning,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to reject order.",
      },
      { status: 500 }
    );
  }
}
