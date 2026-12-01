import { getCatalogFieldsByStage, type CatalogField } from "./form-catalog";

export type SheetRow = Record<string, string | number | null>;

export interface OrderRecordForSheet {
  id: string;
  form_id?: string;
  status?: string;
  created_at?: string;
  updated_at?: string;
  answers?: Record<string, unknown> | null;
  stage2?: Record<string, unknown> | null;
}

function serializeFieldValue(field: CatalogField, raw: unknown): string | number | null {
  if (raw === undefined || raw === null || raw === "") {
    return null;
  }

  if (field.type === "checkbox") {
    if (Array.isArray(raw)) {
      const items = raw.map((v) => String(v)).filter(Boolean);
      return items.length > 0 ? items.join(", ") : null;
    }
    return String(raw);
  }

  if (field.type === "file") {
    // File fields store their Supabase storage_path string
    return String(raw);
  }

  if (field.type === "number") {
    const num = typeof raw === "number" ? raw : Number(raw);
    return Number.isFinite(num) ? num : null;
  }

  return String(raw);
}

export function buildCreateRow(
  order: OrderRecordForSheet,
  formId: string
): SheetRow {
  const row: SheetRow = {
    order_id: order.id,
    form_id: formId,
    created_at: order.created_at ?? new Date().toISOString(),
    status: order.status ?? "pending",
  };

  const answers = order.answers ?? {};
  for (const field of getCatalogFieldsByStage(1)) {
    row[field.key] = serializeFieldValue(field, answers[field.key]);
  }

  return row;
}

export function buildStage2Row(order: OrderRecordForSheet): SheetRow {
  const row: SheetRow = {
    order_id: order.id,
    stage2_submitted_at: order.updated_at ?? new Date().toISOString(),
  };

  const stage2 = order.stage2 ?? {};
  for (const field of getCatalogFieldsByStage(2)) {
    row[field.key] = serializeFieldValue(field, stage2[field.key]);
  }

  return row;
}

export function buildStatusRow(orderId: string, status: string): SheetRow {
  return {
    order_id: orderId,
    status,
  };
}

export function buildFullRow(order: OrderRecordForSheet): SheetRow {
  const base = buildCreateRow(order, order.form_id ?? "");
  if (order.stage2) {
    const stage2Part = buildStage2Row(order);
    return {
      ...base,
      ...stage2Part,
      status: order.status ?? base.status,
    };
  }
  return base;
}
