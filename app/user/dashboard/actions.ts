"use server";

import { getCatalogFieldsByStage } from "@/lib/form-catalog";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { extractFormConfig } from "@/lib/validation";

export interface UserAssignedForm {
  id: string;
  name: string;
  submission_limit: number;
  submitted_count: number;
  assigned_at: string;
}

export interface UserDashboardOrder {
  id: string;
  form_id: string;
  form_name: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  stage1Done: boolean;
  stage2Done: boolean;
  stage2Enabled: boolean;
  isCompleted: boolean;
}

function isFieldFilled(val: unknown): boolean {
  if (val === undefined || val === null || val === "") return false;
  if (Array.isArray(val)) return val.length > 0;
  return true;
}

export async function getUserDashboardData(): Promise<{
  userEmail?: string;
  assignedForms?: UserAssignedForm[];
  orders?: UserDashboardOrder[];
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const supabaseAdmin = createAdminClient();

  // 1. Load forms sent to this user ("New Forms")
  let assignedForms: UserAssignedForm[] = [];
  const { data: assignments, error: assignError } = await supabaseAdmin
    .from("form_assignments")
    .select("form_id, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (assignError) {
    return { error: "Failed to load assigned forms: " + assignError.message };
  }

  if (assignments && assignments.length > 0) {
    const assignedFormIds = Array.from(
      new Set(assignments.map((a: { form_id: string }) => a.form_id))
    );
    const { data: assignedFormRows } = await supabaseAdmin
      .from("forms")
      .select("id, name, submission_limit, submitted_count")
      .in("id", assignedFormIds);

    const formById = new Map<
      string,
      { id: string; name: string; submission_limit: number; submitted_count: number }
    >((assignedFormRows ?? []).map((f: any) => [f.id, f]));

    assignedForms = assignments
      .map((a: { form_id: string; created_at: string }) => {
        const f = formById.get(a.form_id);
        if (!f) return null;
        return {
          id: f.id,
          name: f.name,
          submission_limit: f.submission_limit,
          submitted_count: f.submitted_count,
          assigned_at: a.created_at,
        };
      })
      .filter((x: UserAssignedForm | null): x is UserAssignedForm => x !== null);
  }

  // 2. Load user's orders (never select access_token)
  const { data: orders, error: ordersError } = await supabase
    .from("orders")
    .select("id, form_id, status, answers, stage2, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (ordersError) {
    return { error: ordersError.message };
  }

  if (!orders || orders.length === 0) {
    return { userEmail: user.email ?? "", assignedForms, orders: [] };
  }

  const formIds = Array.from(new Set(orders.map((o) => o.form_id)));

  const { data: forms } = await supabase
    .from("forms")
    .select("id, name, submission_limit")
    .in("id", formIds);

  const { data: formFields } = await supabase
    .from("form_fields")
    .select("form_id, key, options")
    .in("form_id", formIds);

  const formsMap = new Map((forms ?? []).map((f) => [f.id, f]));

  const mapped: UserDashboardOrder[] = orders.map((order) => {
    const form = formsMap.get(order.form_id) ?? {
      id: order.form_id,
      name: order.form_id,
      submission_limit: 1,
    };
    const fieldsForForm = (formFields ?? []).filter(
      (ff) => ff.form_id === order.form_id
    );
    const config = extractFormConfig(form, fieldsForForm);

    const stage1Fields = getCatalogFieldsByStage(1).filter(
      (f) => config.fields[f.key]?.enabled
    );
    const stage1Done = stage1Fields.some((f) =>
      isFieldFilled(order.answers?.[f.key])
    );

    const stage2Enabled = config.stages.stage2;
    const stage2Fields = stage2Enabled
      ? getCatalogFieldsByStage(2).filter((f) => config.fields[f.key]?.enabled)
      : [];

    const stage2Done =
      stage2Enabled &&
      stage2Fields.length > 0 &&
      stage2Fields.every((f) => isFieldFilled(order.stage2?.[f.key]));

    const isCompleted = stage2Enabled ? stage1Done && stage2Done : stage1Done;

    return {
      id: order.id,
      form_id: order.form_id,
      form_name: form.name,
      status: order.status,
      created_at: order.created_at,
      stage1Done,
      stage2Done,
      stage2Enabled,
      isCompleted,
    };
  });

  return { userEmail: user.email ?? "", assignedForms, orders: mapped };
}
