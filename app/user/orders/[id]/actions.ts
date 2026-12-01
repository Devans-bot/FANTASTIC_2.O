"use server";

import { getCatalogFieldsByStage } from "@/lib/form-catalog";
import { buildStage2Row } from "@/lib/sheet-rows";
import { syncOrder } from "@/lib/sheet-sync";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  buildSubmissionSchema,
  extractFormConfig,
  type FormConfig,
} from "@/lib/validation";

export interface UserOrderDetail {
  id: string;
  form_id: string;
  form_name: string;
  status: "pending" | "approved" | "rejected";
  answers: Record<string, unknown>;
  stage2: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface UploadedFileMeta {
  fieldKey: string;
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
}

function isFieldFilled(val: unknown): boolean {
  if (val === undefined || val === null || val === "") return false;
  if (Array.isArray(val)) return val.length > 0;
  return true;
}

export async function getUserOrderDetail(orderId: string): Promise<{
  order?: UserOrderDetail;
  config?: FormConfig;
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  // Never select access_token
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("id, form_id, status, answers, stage2, created_at, updated_at, user_id")
    .eq("id", orderId)
    .eq("user_id", user.id)
    .single();

  if (orderError || !order) {
    return { error: "Order not found." };
  }

  const { data: form, error: formError } = await supabase
    .from("forms")
    .select("id, name, submission_limit")
    .eq("id", order.form_id)
    .single();

  if (formError || !form) {
    return { error: "Form not found." };
  }

  const { data: formFields } = await supabase
    .from("form_fields")
    .select("key, options")
    .eq("form_id", order.form_id);

  const config = extractFormConfig(form, formFields);

  return {
    order: {
      id: order.id,
      form_id: order.form_id,
      form_name: form.name,
      status: order.status,
      answers: (order.answers ?? {}) as Record<string, unknown>,
      stage2: (order.stage2 ?? null) as Record<string, unknown> | null,
      created_at: order.created_at,
      updated_at: order.updated_at,
    },
    config,
  };
}

export async function saveUserStage2(
  orderId: string,
  newFields: Record<string, unknown>,
  uploadedFiles: UploadedFileMeta[]
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const supabaseAdmin = createAdminClient();

  // Re-check ownership & status server-side
  const { data: order, error: orderError } = await supabaseAdmin
    .from("orders")
    .select("id, form_id, user_id, status, stage2")
    .eq("id", orderId)
    .single();

  if (orderError || !order || order.user_id !== user.id) {
    return { error: "Order not found or access denied." };
  }

  if (order.status !== "approved") {
    return {
      error: "Stage 2 is locked until your order is approved by an admin.",
    };
  }

  const { data: form, error: formError } = await supabaseAdmin
    .from("forms")
    .select("id, name, submission_limit")
    .eq("id", order.form_id)
    .single();

  if (formError || !form) {
    return { error: "Form not found." };
  }

  const { data: formFields } = await supabaseAdmin
    .from("form_fields")
    .select("key, options")
    .eq("form_id", order.form_id);

  const config = extractFormConfig(form, formFields);
  if (!config.stages.stage2) {
    return { error: "Stage 2 is not enabled for this form." };
  }

  const existingStage2 = (order.stage2 ?? {}) as Record<string, unknown>;
  const stage2CatalogKeys = new Set(
    getCatalogFieldsByStage(2)
      .filter((f) => config.fields[f.key]?.enabled)
      .map((f) => f.key)
  );

  // Enforce that only previously-empty enabled Stage 2 fields can be saved
  const sanitizedNewFields: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(newFields)) {
    if (!stage2CatalogKeys.has(key)) continue;
    if (isFieldFilled(existingStage2[key])) {
      return {
        error: `Field "${key}" has already been submitted and cannot be modified.`,
      };
    }
    if (isFieldFilled(value)) {
      sanitizedNewFields[key] = value;
    }
  }

  const mergedStage2 = {
    ...existingStage2,
    ...sanitizedNewFields,
  };

  // Validate with buildSubmissionSchema
  const schema = buildSubmissionSchema(config, 2);
  const parsed = schema.safeParse(mergedStage2);
  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  const updatedAt = new Date().toISOString();
  const { error: updateError } = await supabaseAdmin
    .from("orders")
    .update({
      stage2: parsed.data,
      updated_at: updatedAt,
    })
    .eq("id", order.id)
    .eq("user_id", user.id);

  if (updateError) {
    return { error: "Failed to save Stage 2: " + updateError.message };
  }

  // Insert uploaded file metadata into order_files
  const validUploads = uploadedFiles.filter(
    (uf) =>
      stage2CatalogKeys.has(uf.fieldKey) &&
      !isFieldFilled(existingStage2[uf.fieldKey]) &&
      uf.storagePath
  );

  if (validUploads.length > 0) {
    const fileRows = validUploads.map((uf) => ({
      order_id: order.id,
      field_key: uf.fieldKey,
      storage_path: uf.storagePath,
      mime_type: uf.mimeType,
      size_bytes: uf.sizeBytes,
    }));

    const { error: filesError } = await supabaseAdmin
      .from("order_files")
      .insert(fileRows);

    if (filesError) {
      return {
        error: "Stage 2 saved, but failed to record file metadata: " + filesError.message,
      };
    }
  }

  // Sync Stage 2 update to Google Sheet
  await syncOrder(
    order.id,
    buildStage2Row({
      id: order.id,
      updated_at: updatedAt,
      stage2: parsed.data as Record<string, unknown>,
    })
  );

  return { success: true, stage2: parsed.data };
}
