import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { orderId, storagePath } = await request.json();
    if (!orderId || !storagePath || typeof storagePath !== "string") {
      return NextResponse.json(
        { error: "Missing orderId or storagePath" },
        { status: 400 }
      );
    }

    const supabaseAdmin = createAdminClient();

    // Verify ownership of the order
    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .select("id, user_id, answers, stage2")
      .eq("id", orderId)
      .single();

    if (orderError || !order || order.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Verify storagePath belongs to this order (in answers, stage2, or order_files)
    const answerValues = Object.values(order.answers ?? {});
    const stage2Values = Object.values(order.stage2 ?? {});
    let pathOwnedByOrder =
      answerValues.includes(storagePath) || stage2Values.includes(storagePath);

    if (!pathOwnedByOrder) {
      const { data: fileRow } = await supabaseAdmin
        .from("order_files")
        .select("id")
        .eq("order_id", orderId)
        .eq("storage_path", storagePath)
        .maybeSingle();
      pathOwnedByOrder = Boolean(fileRow);
    }

    if (!pathOwnedByOrder) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { data, error } = await supabaseAdmin.storage
      .from("orders")
      .createSignedUrl(storagePath, 600);

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Failed to create signed URL" },
        { status: 500 }
      );
    }

    return NextResponse.json({ signedUrl: data.signedUrl });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
