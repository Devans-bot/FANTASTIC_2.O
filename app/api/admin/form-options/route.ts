import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthContext } from "@/lib/supabase/auth";
import type { FormOptionKind } from "@/types/db";

const ALLOWED_KINDS: FormOptionKind[] = ["manager", "deal_type", "platform"];

function generateUniqueManagerCode(existingLabels: string[]): string {
  const used = new Set<string>();
  for (const label of existingLabels) {
    const match = label.match(/\bMN(\d+)\b/i);
    if (match) used.add(`MN${match[1]}`);
  }
  for (let i = 0; i < 200; i++) {
    const code = `MN${Math.floor(10 + Math.random() * 90)}`;
    if (!used.has(code)) return code;
  }
  return `MN${Math.floor(100 + Math.random() * 900)}`;
}

async function requireStaff() {
  const auth = await getAuthContext();
  if (!auth || (auth.role !== "admin" && auth.role !== "employee")) {
    return null;
  }
  return auth;
}

export async function POST(request: Request) {
  try {
    const auth = await requireStaff();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const kind = body?.kind as FormOptionKind;
    const rawLabel = typeof body?.label === "string" ? body.label.trim() : "";

    if (!ALLOWED_KINDS.includes(kind)) {
      return NextResponse.json({ error: "Invalid option kind." }, { status: 400 });
    }
    if (!rawLabel) {
      return NextResponse.json(
        { error: "Option name cannot be empty." },
        { status: 400 }
      );
    }

    const adminSupabase = createAdminClient();
    const { data: existing, error: fetchErr } = await adminSupabase
      .from("form_options")
      .select("id, label, sort_order")
      .eq("kind", kind);

    if (fetchErr) {
      return NextResponse.json({ error: fetchErr.message }, { status: 500 });
    }

    const rows = existing ?? [];
    const finalLabel =
      kind === "manager" && !/\bMN\d+\b/i.test(rawLabel)
        ? `${rawLabel} - ${generateUniqueManagerCode(rows.map((r) => r.label))}`
        : rawLabel;

    const duplicate = rows.some(
      (r) => r.label.trim().toLowerCase() === finalLabel.toLowerCase()
    );
    if (duplicate) {
      return NextResponse.json(
        { error: "This option already exists." },
        { status: 409 }
      );
    }

    const maxSort = rows.reduce((max, r) => Math.max(max, r.sort_order ?? 0), 0);

    const { data, error } = await adminSupabase
      .from("form_options")
      .insert({
        kind,
        label: finalLabel,
        is_hidden: false,
        sort_order: maxSort + 1,
      })
      .select("id, kind, label, is_hidden, sort_order")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ option: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to add option." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireStaff();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const id = typeof body?.id === "string" ? body.id : "";
    if (!id) {
      return NextResponse.json({ error: "Missing option ID." }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    if (typeof body?.label === "string") {
      const trimmed = body.label.trim();
      if (!trimmed) {
        return NextResponse.json(
          { error: "Option name cannot be empty." },
          { status: 400 }
        );
      }
      updates.label = trimmed;
    }
    if (typeof body?.is_hidden === "boolean") {
      updates.is_hidden = body.is_hidden;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No updates provided." },
        { status: 400 }
      );
    }

    const adminSupabase = createAdminClient();
    const { data, error } = await adminSupabase
      .from("form_options")
      .update(updates)
      .eq("id", id)
      .select("id, kind, label, is_hidden, sort_order")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ option: data });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to update option.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireStaff();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const id = typeof body?.id === "string" ? body.id : "";
    if (!id) {
      return NextResponse.json({ error: "Missing option ID." }, { status: 400 });
    }

    const adminSupabase = createAdminClient();
    const { error } = await adminSupabase
      .from("form_options")
      .delete()
      .eq("id", id);

    if (!error) {
      return NextResponse.json({ mode: "deleted" });
    }

    // If referenced by existing orders (FK violation 23503), hide from buyer dropdown instead
    if (error.code === "23503") {
      const { error: hideErr } = await adminSupabase
        .from("form_options")
        .update({ is_hidden: true })
        .eq("id", id);

      if (hideErr) {
        return NextResponse.json({ error: hideErr.message }, { status: 500 });
      }
      return NextResponse.json({ mode: "hidden" });
    }

    return NextResponse.json({ error: error.message }, { status: 500 });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to delete option.",
      },
      { status: 500 }
    );
  }
}
