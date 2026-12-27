import { NextResponse } from "next/server";
import { isEmailConfigured, sendBuyerSignupOtpEmail } from "@/lib/email";
import { createSignupOtpToken, generateSixDigitOtp } from "@/lib/signup-otp";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const fullName =
      typeof body?.fullName === "string" ? body.fullName.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    if (!isEmailConfigured()) {
      return NextResponse.json(
        { error: "Email service is not configured on the server." },
        { status: 500 }
      );
    }

    const adminSupabase = createAdminClient();

    // Check if email already exists in profiles or auth.users
    const { data: existingProfile } = await adminSupabase
      .from("profiles")
      .select("id")
      .ilike("email", email)
      .maybeSingle();

    if (existingProfile) {
      return NextResponse.json(
        {
          error:
            "An account with this email already exists. Please go back and sign in.",
        },
        { status: 409 }
      );
    }

    const { data: usersList } = await adminSupabase.auth.admin.listUsers({
      perPage: 1000,
    });
    const existingAuthUser = (usersList?.users ?? []).find(
      (u) => (u.email ?? "").toLowerCase() === email
    );

    if (existingAuthUser) {
      return NextResponse.json(
        {
          error:
            "An account with this email already exists. Please go back and sign in.",
        },
        { status: 409 }
      );
    }

    const otp = generateSixDigitOtp();
    const token = createSignupOtpToken(email, otp);

    const emailRes = await sendBuyerSignupOtpEmail({
      toEmail: email,
      fullName: fullName || null,
      otp,
    });

    if (!emailRes.ok) {
      return NextResponse.json(
        { error: emailRes.error ?? "Failed to send verification code." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, token });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to send verification code.",
      },
      { status: 500 }
    );
  }
}
