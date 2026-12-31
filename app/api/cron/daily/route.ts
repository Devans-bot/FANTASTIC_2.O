import { NextResponse } from "next/server";
import { isEmailConfigured, sendPhase2ReminderEmail } from "@/lib/email";
import { deleteOrdersFromSheet } from "@/lib/sheet-sync";
import { SCREENSHOT_BUCKET } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function isAuthorizedCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    // Require CRON_SECRET in production; allow local dev if unset
    return process.env.NODE_ENV !== "production";
  }
  const authHeader = request.headers.get("authorization");
  return authHeader === `Bearer ${secret}`;
}

async function runDailyJobs() {
  const adminSupabase = createAdminClient();
  const now = new Date();
  const nowIso = now.toISOString();
  const twentyDaysAgoIso = new Date(
    now.getTime() - 20 * 24 * 60 * 60 * 1000
  ).toISOString();

  // -------------------------------------------------------------------------
  // 1. 20-Day Phase 2 Reminder Emails
  // -------------------------------------------------------------------------
  let remindersSent = 0;
  let remindersFailed = 0;
  const reminderErrors: string[] = [];

  const { data: overdueOrders, error: reminderQueryErr } = await adminSupabase
    .from("orders")
    .select(
      "id, buyer_id, submitted_at, asin_orders(asin), brands(name), product_wanted:products!product_wanted_id(name)"
    )
    .in("status", ["pending", "approved"])
    .is("phase2_submitted_at", null)
    .is("phase2_reminder_sent_at", null)
    .lte("submitted_at", twentyDaysAgoIso);

  if (reminderQueryErr) {
    reminderErrors.push(`Query error: ${reminderQueryErr.message}`);
  } else if (overdueOrders && overdueOrders.length > 0 && isEmailConfigured()) {
    const buyerIds = Array.from(
      new Set(overdueOrders.map((o: any) => o.buyer_id).filter(Boolean))
    );

    const profileMap = new Map<
      string,
      { email: string | null; full_name: string | null }
    >();

    if (buyerIds.length > 0) {
      const { data: profiles } = await adminSupabase
        .from("profiles")
        .select("id, email, full_name")
        .in("id", buyerIds);

      for (const p of (profiles ?? []) as any[]) {
        profileMap.set(p.id, {
          email: p.email ?? null,
          full_name: p.full_name ?? null,
        });
      }
    }

    for (const order of overdueOrders as any[]) {
      const profile = profileMap.get(order.buyer_id);
      let toEmail = profile?.email ?? null;

      if (!toEmail) {
        const { data: authUser } = await adminSupabase.auth.admin.getUserById(
          order.buyer_id
        );
        toEmail = authUser?.user?.email ?? null;
      }

      if (!toEmail) {
        remindersFailed++;
        reminderErrors.push(`No email for buyer ${order.buyer_id}`);
        continue;
      }

      const sendRes = await sendPhase2ReminderEmail({
        toEmail,
        buyerName: profile?.full_name ?? null,
        orderId: order.id,
        asin: order.asin_orders?.asin ?? "—",
        brandName: order.brands?.name ?? "—",
        productName: order.product_wanted?.name ?? "—",
      });

      if (sendRes.ok) {
        await adminSupabase
          .from("orders")
          .update({ phase2_reminder_sent_at: nowIso })
          .eq("id", order.id);
        remindersSent++;
      } else {
        remindersFailed++;
        if (sendRes.error) {
          reminderErrors.push(`Order ${order.id}: ${sendRes.error}`);
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // 2. 90-Day Auto-Expiry Cleanup (DB records + Storage screenshots)
  // -------------------------------------------------------------------------
  let expiredOrdersDeleted = 0;
  let screenshotsDeleted = 0;
  const expiryErrors: string[] = [];

  const { data: expiredOrders, error: expiryQueryErr } = await adminSupabase
    .from("orders")
    .select(
      "id, order_id_screenshot_path, delivered_screenshot_path, live_review_screenshot_path, seller_feedback_screenshot_path"
    )
    .eq("status", "completed")
    .not("expires_at", "is", null)
    .lte("expires_at", nowIso);

  if (expiryQueryErr) {
    expiryErrors.push(`Query error: ${expiryQueryErr.message}`);
  } else if (expiredOrders && expiredOrders.length > 0) {
    const pathsToDelete: string[] = [];
    const orderIdsToDelete: string[] = [];

    for (const row of expiredOrders as any[]) {
      orderIdsToDelete.push(row.id);
      for (const path of [
        row.order_id_screenshot_path,
        row.delivered_screenshot_path,
        row.live_review_screenshot_path,
        row.seller_feedback_screenshot_path,
      ]) {
        if (typeof path === "string" && path.trim().length > 0) {
          pathsToDelete.push(path);
        }
      }
    }

    if (pathsToDelete.length > 0) {
      // Remove storage objects in batches of 100
      for (let i = 0; i < pathsToDelete.length; i += 100) {
        const batch = pathsToDelete.slice(i, i + 100);
        const { error: storageErr } = await adminSupabase.storage
          .from(SCREENSHOT_BUCKET)
          .remove(batch);
        if (storageErr) {
          expiryErrors.push(`Storage delete error: ${storageErr.message}`);
        } else {
          screenshotsDeleted += batch.length;
        }
      }
    }

    const { error: deleteErr } = await adminSupabase
      .from("orders")
      .delete()
      .in("id", orderIdsToDelete);

    if (deleteErr) {
      expiryErrors.push(`Order delete error: ${deleteErr.message}`);
    } else {
      expiredOrdersDeleted = orderIdsToDelete.length;
      await deleteOrdersFromSheet(orderIdsToDelete);
    }
  }

  return {
    ok: reminderErrors.length === 0 && expiryErrors.length === 0,
    ranAt: nowIso,
    remindersSent,
    remindersFailed,
    expiredOrdersDeleted,
    screenshotsDeleted,
    ...(reminderErrors.length > 0 ? { reminderErrors } : {}),
    ...(expiryErrors.length > 0 ? { expiryErrors } : {}),
  };
}

export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await runDailyJobs();
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Cron job failed.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  return GET(request);
}
