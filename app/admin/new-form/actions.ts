"use server";

import { createAdminClient, createClient } from "@/lib/supabase/server";
import { ADMIN_USER_ID, isAdminUser } from "@/lib/auth";
import { FORM_FIELD_CATALOG } from "@/lib/form-catalog";
import {
  CONFIG_FIELD_KEY,
  formConfigSchema,
  resolveStaticFieldOptions,
  type FormConfig,
} from "@/lib/validation";

export async function createTemporaryForm(formData: FormConfig) {
  // Validate full form configuration server-side
  const parsed = formConfigSchema.safeParse(formData);
  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  const config = parsed.data;
  const { name, id, submission_limit } = config;
  const supabase = await createClient();

  // Check if ID already exists
  const { data: existing } = await supabase
    .from("forms")
    .select("id")
    .eq("id", id)
    .single();

  if (existing) {
    return { error: `Form ID "${id}" already exists. Please choose a unique ID.` };
  }

  // Get current user session
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAdminUser(user)) {
    return { error: "Unauthorized" };
  }

  // Insert form record
  const { error: formError } = await supabase.from("forms").insert({
    id,
    name,
    submission_limit,
    created_by: user.id,
  });

  if (formError) {
    return { error: formError.message };
  }

  // Persist enabled catalog fields + full config metadata row in form_fields
  const enabledFieldRows = FORM_FIELD_CATALOG.filter((field) => {
    const stageEnabled = field.stage === 1 ? config.stages.stage1 : config.stages.stage2;
    return stageEnabled && config.fields[field.key]?.enabled;
  }).map((field, index) => {
    const entry = config.fields[field.key];
    const isRequired = field.allowRequiredOverride
      ? entry.required
      : field.defaultRequired;

    let options: unknown = null;
    if (field.dependsOn === "brand" && field.brandKind) {
      const kind = field.brandKind;
      options = Object.fromEntries(
        Object.entries(config.brandConfig).map(([brand, cfg]) => [brand, cfg[kind]])
      );
    } else if (field.type === "select" || field.type === "checkbox") {
      options = resolveStaticFieldOptions(field, config);
    }

    return {
      form_id: id,
      key: field.key,
      label: field.label,
      field_type: field.type,
      stage: field.stage,
      section: field.section,
      required: isRequired,
      options,
      depends_on: field.dependsOn ?? null,
      position: index + 1,
    };
  });

  const configMetaRow = {
    form_id: id,
    key: CONFIG_FIELD_KEY,
    label: "Form Configuration",
    field_type: "config",
    stage: 0,
    section: "meta",
    required: false,
    options: config,
    depends_on: null,
    position: 0,
  };

  const { error: fieldsError } = await supabase
    .from("form_fields")
    .insert([configMetaRow, ...enabledFieldRows]);

  if (fieldsError) {
    return { error: "Failed to save form fields configuration: " + fieldsError.message };
  }

  return { success: true, formId: id };
}

export interface ExistingUserItem {
  id: string;
  email: string;
}

export async function listExistingUsers(): Promise<{
  users?: ExistingUserItem[];
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAdminUser(user)) {
    return { error: "Unauthorized" };
  }

  const supabaseAdmin = createAdminClient();
  const { data, error } = await supabaseAdmin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });

  if (error) {
    return { error: error.message };
  }

  const users: ExistingUserItem[] = (data?.users ?? [])
    .filter((u: { id: string; email?: string }) => u.id !== ADMIN_USER_ID)
    .map((u: { id: string; email?: string }) => ({
      id: u.id,
      email: u.email ?? "(no email)",
    }));

  return { users };
}

export async function sendFormToUsers(
  formId: string,
  userIds: string[]
): Promise<{ success?: boolean; count?: number; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAdminUser(user)) {
    return { error: "Unauthorized" };
  }

  const uniqueUserIds = Array.from(
    new Set(userIds.filter((uid) => uid && uid !== ADMIN_USER_ID))
  );

  if (uniqueUserIds.length === 0) {
    return { error: "Please select at least one user." };
  }

  const supabaseAdmin = createAdminClient();
  const rows = uniqueUserIds.map((uid) => ({
    form_id: formId,
    user_id: uid,
    assigned_by: user.id,
  }));

  const { error } = await supabaseAdmin
    .from("form_assignments")
    .upsert(rows, { onConflict: "form_id,user_id" });

  if (error) {
    return { error: error.message };
  }

  return { success: true, count: uniqueUserIds.length };
}
