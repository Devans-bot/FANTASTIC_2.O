import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { isAdminUser } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!isAdminUser(user)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { storagePath } = await request.json();
    if (!storagePath) {
      return NextResponse.json({ error: "Missing storagePath" }, { status: 400 });
    }

    const supabaseAdmin = createAdminClient();

    // Generate signed URL valid for 10 minutes (600 seconds)
    const { data, error } = await supabaseAdmin.storage
      .from("orders")
      .createSignedUrl(storagePath, 600);

    if (error || !data) {
      return NextResponse.json({ error: error?.message || "Failed to create signed URL" }, { status: 500 });
    }

    return NextResponse.json({ signedUrl: data.signedUrl });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
