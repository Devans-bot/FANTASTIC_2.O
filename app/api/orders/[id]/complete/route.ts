import { NextResponse } from "next/server";
import { logStaffActivity } from "@/lib/audit";
import { logBuyerEvent } from "@/lib/buyer-log";
import { syncOrderToSheet } from "@/lib/sheet-sync";
import { isEmailConfigured, sendPhase2ApprovedEmail } from "@/lib/email";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthContext } from "@/lib/supabase/auth";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthContext();
    if (!auth || (auth.role !== "admin" && auth.role !== "employee")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: orderId } = await context.params;
    if (!orderId) {
      return NextResponse.json({ error: "Missing order ID." }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    // Load order details + buyer email (server-side only, safe for employee actions)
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

    const now = new Date();
    const completedAt = now.toISOString();
    const expiresAt = new Date(
      now.getTime() + 90 * 24 * 60 * 60 * 1000
    ).toISOString();

    let updateRes = await adminSupabase
      .from("orders")
      .update({
        status: "completed",
        completed_at: completedAt,
        expires_at: expiresAt,
      })
      .eq("id", orderId);

    // Fallback if expires_at column hasn't been migrated yet
    if (updateRes.error?.code === "42703") {
      updateRes = await adminSupabase
        .from("orders")
        .update({
          status: "completed",
          completed_at: completedAt,
        })
        .eq("id", orderId);
    }

    if (updateRes.error) {
      return NextResponse.json(
        { error: updateRes.error.message },
        { status: 500 }
      );
    }

    await logStaffActivity(adminSupabase, {
      action: "approve_phase2",
      orderId,
      asin: (orderRow as any).asin_orders?.asin ?? null,
      brandName: (orderRow as any).brands?.name ?? null,
      productName: (orderRow as any).product_wanted?.name ?? null,
      orderAmount: Number((orderRow as any).order_amount ?? 0),
      actor: {
        id: auth.userId,
        email: auth.email || null,
        name: auth.fullName,
        role: auth.role === "employee" ? "employee" : "admin",
      },
    });

    // Look up buyer email and send Phase 2 approval email (non-blocking failure)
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
      eventType: "phase2_approved",
      buyerId: (orderRow as any).buyer_id,
      buyerName: buyerProfile?.full_name ?? null,
      buyerEmail,
      orderId,
      asin: (orderRow as any).asin_orders?.asin ?? null,
      brandName: (orderRow as any).brands?.name ?? null,
      productName: (orderRow as any).product_wanted?.name ?? null,
      orderAmount: Number((orderRow as any).order_amount ?? 0),
      details: "Phase 2 form approved — order completed",
    });

    if (buyerEmail && isEmailConfigured()) {
      const emailRes = await sendPhase2ApprovedEmail({
        toEmail: buyerEmail,
        buyerName: buyerProfile?.full_name ?? null,
        asin: (orderRow as any).asin_orders?.asin ?? "—",
        brandName: (orderRow as any).brands?.name ?? "—",
        productName: (orderRow as any).product_wanted?.name ?? "—",
        orderAmount: Number((orderRow as any).order_amount ?? 0),
      });
      emailSent = emailRes.ok;
      if (!emailRes.ok) {
        emailWarning = emailRes.error;
      }
    } else if (!isEmailConfigured()) {
      emailWarning = "Email provider is not configured; email skipped.";
    }

    await syncOrderToSheet(orderId, "phase2_approved");

    return NextResponse.json({
      completedAt,
      expiresAt,
      emailSent,
      emailWarning,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to complete order.",
      },
      { status: 500 }
    );
  }
}
