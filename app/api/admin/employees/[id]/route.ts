import { NextResponse } from "next/server";
import { logStaffActivity } from "@/lib/audit";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthContext } from "@/lib/supabase/auth";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthContext();
    if (!auth || auth.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    if (!id) {
      return NextResponse.json(
        { error: "Missing employee ID." },
        { status: 400 }
      );
    }

    if (id === auth.userId) {
      return NextResponse.json(
        { error: "You cannot remove your own account." },
        { status: 400 }
      );
    }

    const adminSupabase = createAdminClient();

    const { data: target, error: lookupErr } = await adminSupabase
      .from("profiles")
      .select("id, email, full_name, role")
      .eq("id", id)
      .maybeSingle();

    if (lookupErr) {
      return NextResponse.json({ error: lookupErr.message }, { status: 500 });
    }

    if (!target || target.role !== "employee") {
      return NextResponse.json(
        { error: "Employee account not found." },
        { status: 404 }
      );
    }

    // Delete from Supabase Auth (cascades or cleans up session immediately)
    const { error: deleteAuthErr } =
      await adminSupabase.auth.admin.deleteUser(id);

    if (deleteAuthErr) {
      return NextResponse.json(
        { error: deleteAuthErr.message },
        { status: 500 }
      );
    }

    // Ensure profile row is removed even if no ON DELETE CASCADE exists
    await adminSupabase.from("profiles").delete().eq("id", id);

    await logStaffActivity(adminSupabase, {
      action: "remove_employee",
      details: target.full_name
        ? `${target.full_name} (${target.email ?? id})`
        : (target.email ?? id),
      actor: {
        id: auth.userId,
        email: auth.email || null,
        name: auth.fullName,
        role: "admin",
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to remove employee.",
      },
      { status: 500 }
    );
  }
}
