"use server";

import { after } from "next/server";
import { buildCreateRow } from "@/lib/sheet-rows";
import { syncOrder } from "@/lib/sheet-sync";
import { createClient } from "@/lib/supabase/server";
import { buildSubmissionSchema, extractFormConfig } from "@/lib/validation";

export async function submitRespondentOrder(
  formId: string,
  answers: Record<string, unknown>
) {
  const supabase = await createClient();

  // Load form first so submission_limit is checked before schema validation
  const { data: form, error: formError } = await supabase
    .from("forms")
    .select("id, name, submission_limit, submitted_count")
    .eq("id", formId)
    .single();

  if (formError || !form) {
    return { error: "Form not found." };
  }

  if (form.submitted_count >= form.submission_limit) {
    return {
      status: "full",
      error: "Request full. This form has reached its submission limit.",
    };
  }

  // Load form_fields config (or fall back to full Stage 1 catalog for legacy forms)
  const { data: formFields } = await supabase
    .from("form_fields")
    .select("key, options")
    .eq("form_id", formId);

  const config = extractFormConfig(form, formFields);

  if (!config.stages.stage1) {
    return { error: "Stage 1 submissions are not enabled for this form." };
  }

  // Validate answers server-side against the form's configured schema
  const schema = buildSubmissionSchema(config, 1);
  const parsed = schema.safeParse(answers);
  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  // Call atomic RPC function submit_order (also enforces submission_limit atomically)
  const { data, error } = await supabase.rpc("submit_order", {
    p_form_id: formId,
    p_answers: parsed.data,
  });

  if (error) {
    return { error: "Submission error: " + error.message };
  }

  if (data.status === "not_found") {
    return { error: "Form not found." };
  }

  if (data.status === "full") {
    return {
      status: "full",
      error: "Request full. This form has reached its submission limit.",
    };
  }

  if (data.status === "ok") {
    after(async () => {
      await syncOrder(
        data.order_id,
        buildCreateRow(
          {
            id: data.order_id,
            form_id: formId,
            status: "pending",
            created_at: new Date().toISOString(),
            answers: parsed.data as Record<string, unknown>,
          },
          formId
        )
      );
    });

    return {
      success: true,
      orderId: data.order_id,
      token: data.token,
    };
  }

  return { error: "Unknown submission response status." };
}
