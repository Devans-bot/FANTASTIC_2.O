import { NextResponse } from "next/server";
import { logBuyerEvent } from "@/lib/buyer-log";
import { verifySignupOtpToken } from "@/lib/signup-otp";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const fullName =
      typeof body?.fullName === "string" ? body.fullName.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const otp = typeof body?.otp === "string" ? body.otp.trim() : "";
    const token = typeof body?.token === "string" ? body.token : "";

    if (!email || !password || !otp || !token) {
      return NextResponse.json(
        { error: "Missing required verification fields." },
        { status: 400 }
      );
    }

    const check = verifySignupOtpToken(token, email, otp);
    if (!check.valid) {
      return NextResponse.json(
        { error: check.reason ?? "Invalid verification code." },
        { status: 400 }
      );
    }

    const adminSupabase = createAdminClient();
    const { data: created, error: createErr } =
      await adminSupabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName || undefined,
          role: "buyer",
        },
      });

    if (createErr || !created.user) {
      return NextResponse.json(
        { error: createErr?.message ?? "Failed to create buyer account." },
        { status: 500 }
      );
    }

    const { error: profileErr } = await adminSupabase.from("profiles").upsert(
      {
        id: created.user.id,
        email,
        full_name: fullName || null,
        role: "buyer",
      },
      { onConflict: "id" }
    );

    if (profileErr) {
      return NextResponse.json({ error: profileErr.message }, { status: 500 });
    }

    await logBuyerEvent(adminSupabase, {
      eventType: "buyer_registered",
      buyerId: created.user.id,
      buyerName: fullName || null,
      buyerEmail: email,
      details: "Verified email via OTP and created buyer account",
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to verify OTP code.",
      },
      { status: 500 }
    );
  }
}
