"use server";

import { buildStage2Row } from "@/lib/sheet-rows";
import { syncOrder } from "@/lib/sheet-sync";
import { createClient } from "@/lib/supabase/server";
import { buildSubmissionSchema, extractFormConfig } from "@/lib/validation";

export async function submitStage2(
  formId: string,
  token: string,
  stage2Data: Record<string, unknown>
) {
  const supabase = await createClient();

  // Verify order by formId and access_token
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("*")
    .eq("form_id", formId)
    .eq("access_token", token)
    .single();

  if (orderError || !order) {
    return { error: "Order not found or invalid token." };
  }

  // Enforce server-side: Stage 2 fields may only be accepted on approved orders
  if (order.status !== "approved") {
    return {
      error: "Stage 2 is locked because this order has not been approved yet.",
    };
  }

  // Load form & its config
  const { data: form, error: formError } = await supabase
    .from("forms")
    .select("id, name, submission_limit")
    .eq("id", formId)
    .single();

  if (formError || !form) {
    return { error: "Form not found." };
  }

  const { data: formFields } = await supabase
    .from("form_fields")
    .select("key, options")
    .eq("form_id", formId);

  const config = extractFormConfig(form, formFields);

  if (!config.stages.stage2) {
    return { error: "Stage 2 is not enabled for this form." };
  }

  const schema = buildSubmissionSchema(config, 2);
  const parsed = schema.safeParse(stage2Data);
  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  // Update order stage2 data
  const updatedAt = new Date().toISOString();
  const { error: updateError } = await supabase
    .from("orders")
    .update({
      stage2: parsed.data,
      updated_at: updatedAt,
    })
    .eq("id", order.id);

  if (updateError) {
    return { error: "Failed to submit Stage 2: " + updateError.message };
  }

  await syncOrder(
    order.id,
    buildStage2Row({
      id: order.id,
      updated_at: updatedAt,
      stage2: parsed.data as Record<string, unknown>,
    })
  );

  return { success: true };
}
