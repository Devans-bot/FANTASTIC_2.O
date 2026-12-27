import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!email) {
      return NextResponse.json(
        { authorized: false, error: "Please enter an email address." },
        { status: 400 }
      );
    }

    const adminSupabase = createAdminClient();
    const { data: profile, error } = await adminSupabase
      .from("profiles")
      .select("role")
      .ilike("email", email)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { authorized: false, error: `Unable to verify authorization: ${error.message}` },
        { status: 500 }
      );
    }

    if (!profile || (profile.role !== "admin" && profile.role !== "employee")) {
      return NextResponse.json({ authorized: false });
    }

    return NextResponse.json({ authorized: true, role: profile.role });
  } catch (err) {
    return NextResponse.json(
      {
        authorized: false,
        error:
          err instanceof Error ? err.message : "Authorization check failed.",
      },
      { status: 500 }
    );
  }
}
