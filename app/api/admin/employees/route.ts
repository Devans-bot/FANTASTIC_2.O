import { NextResponse } from "next/server";
import { logStaffActivity } from "@/lib/audit";
import { isEmailConfigured, sendEmployeeInviteEmail } from "@/lib/email";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthContext } from "@/lib/supabase/auth";

export async function GET() {
  try {
    const auth = await getAuthContext();
    if (!auth || auth.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const adminSupabase = createAdminClient();
    const { data, error } = await adminSupabase
      .from("profiles")
      .select("id, email, full_name, created_at")
      .eq("role", "employee")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ employees: data ?? [] });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to load employees.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getAuthContext();
    if (!auth || auth.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const fullName =
      typeof body?.fullName === "string" ? body.fullName.trim() : "";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    const adminSupabase = createAdminClient();

    // Check if profile already exists
    const { data: existingProfile } = await adminSupabase
      .from("profiles")
      .select("id, role")
      .ilike("email", email)
      .maybeSingle();

    if (existingProfile?.role === "employee") {
      return NextResponse.json(
        { error: "This email is already registered as an employee." },
        { status: 409 }
      );
    }

    if (existingProfile?.role === "admin") {
      return NextResponse.json(
        { error: "This email belongs to an administrator." },
        { status: 409 }
      );
    }

    if (existingProfile?.id) {
      return NextResponse.json(
        {
          error:
            "This email is already registered as a buyer and cannot be invited as an employee.",
        },
        { status: 409 }
      );
    }

    // Create new Supabase Auth user (confirmed, OTP-ready)
    const { data: created, error: createErr } =
      await adminSupabase.auth.admin.createUser({
        email,
        email_confirm: true,
        user_metadata: {
          full_name: fullName || undefined,
          role: "employee",
        },
      });

    if (createErr || !created.user) {
      const msg = createErr?.message ?? "Failed to create employee account.";
      const isDuplicate =
        msg.toLowerCase().includes("already") ||
        msg.toLowerCase().includes("registered");
      return NextResponse.json(
        {
          error: isDuplicate
            ? "This email is already registered and cannot be invited as an employee."
            : msg,
        },
        { status: isDuplicate ? 409 : 500 }
      );
    }

    const userId = created.user.id;
    const createdAt = created.user.created_at ?? new Date().toISOString();

    const { error: profileErr } = await adminSupabase.from("profiles").upsert(
      {
        id: userId,
        email,
        full_name: fullName || null,
        role: "employee",
      },
      { onConflict: "id" }
    );

    if (profileErr) {
      return NextResponse.json(
        { error: profileErr.message },
        { status: 500 }
      );
    }

    // Send invitation email (Gmail SMTP or Resend)
    let emailSent = false;
    let emailWarning: string | null = null;
    if (isEmailConfigured()) {
      const emailRes = await sendEmployeeInviteEmail({
        toEmail: email,
        fullName: fullName || null,
      });
      emailSent = emailRes.ok;
      if (!emailRes.ok) {
        emailWarning = emailRes.error;
      }
    } else {
      emailWarning =
        "Email provider is not configured (set SMTP_USER & SMTP_PASS in .env).";
    }

    await logStaffActivity(adminSupabase, {
      action: "invite_employee",
      details: fullName ? `${fullName} (${email})` : email,
      actor: {
        id: auth.userId,
        email: auth.email || null,
        name: auth.fullName,
        role: "admin",
      },
    });

    return NextResponse.json(
      {
        employee: {
          id: userId,
          email,
          full_name: fullName || null,
          created_at: createdAt,
        },
        emailSent,
        emailWarning,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to invite employee.",
      },
      { status: 500 }
    );
  }
}
