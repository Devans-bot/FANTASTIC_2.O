import { z } from "zod";
import {
  CATALOG_BY_KEY,
  DEFAULT_BRAND_CONFIG,
  FORM_FIELD_CATALOG,
  PHONE_REGEX,
  type BrandProductConfig,
  type CatalogField,
  type FieldStage,
} from "./form-catalog";

export const fieldConfigEntrySchema = z.object({
  enabled: z.boolean(),
  required: z.boolean(),
  options: z.array(z.string().trim().min(1, "Option cannot be empty.")).optional(),
});

export type FieldConfigEntry = z.infer<typeof fieldConfigEntrySchema>;

export const brandProductConfigSchema = z.object({
  ordered: z.array(z.string().trim().min(1)),
  wanted: z.array(z.string().trim().min(1)),
  asin: z.array(z.string().trim().min(1)),
});

export const formRestrictionsSchema = z
  .object({
    brands: z.array(z.string().trim().min(1)).optional(),
    platforms: z.array(z.string().trim().min(1)).optional(),
    dealTypes: z.array(z.string().trim().min(1)).optional(),
  })
  .optional();

export const formConfigSchema = z
  .object({
    name: z.string().trim().min(1, "Form name is required."),
    id: z
      .string()
      .trim()
      .min(3, "Form ID must be at least 3 characters.")
      .max(32, "Form ID must be at most 32 characters.")
      .regex(
        /^[a-zA-Z0-9_-]+$/,
        "Form ID can only contain letters, digits, underscores, and hyphens."
      ),
    submission_limit: z.coerce
      .number()
      .int()
      .min(1, "Submission limit must be at least 1."),
    stages: z
      .object({
        stage1: z.boolean(),
        stage2: z.boolean(),
      })
      .refine((s) => s.stage1 || s.stage2, {
        message: "At least one stage (Stage 1 or Stage 2) must be enabled.",
      }),
    fields: z.record(z.string(), fieldConfigEntrySchema),
    brandConfig: z.record(z.string(), brandProductConfigSchema),
    restrictions: formRestrictionsSchema,
  })
  .superRefine((data, ctx) => {
    for (const [key, entry] of Object.entries(data.fields)) {
      const catalogField = CATALOG_BY_KEY[key];
      if (!catalogField) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["fields", key],
          message: `Unknown field key "${key}".`,
        });
        continue;
      }

      if (!catalogField.allowRequiredOverride && entry.required !== catalogField.defaultRequired) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["fields", key, "required"],
          message: `"${catalogField.label}" required setting cannot be overridden.`,
        });
      }

      const stageEnabled = catalogField.stage === 1 ? data.stages.stage1 : data.stages.stage2;
      if (entry.enabled && stageEnabled && (catalogField.type === "select" || catalogField.type === "checkbox") && !catalogField.dependsOn) {
        const opts = entry.options ?? catalogField.defaultOptions ?? [];
        if (opts.length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["fields", key, "options"],
            message: `"${catalogField.label}" must have at least one option when enabled.`,
          });
        }
      }
    }
  });

export type FormConfig = z.infer<typeof formConfigSchema>;

export function getDefaultFormConfig(
  overrides?: Partial<Pick<FormConfig, "name" | "id" | "submission_limit">>
): FormConfig {
  const fields: Record<string, FieldConfigEntry> = {};
  for (const field of FORM_FIELD_CATALOG) {
    fields[field.key] = {
      enabled: true,
      required: field.defaultRequired,
      ...(field.defaultOptions ? { options: [...field.defaultOptions] } : {}),
    };
  }

  const brandConfig: Record<string, BrandProductConfig> = {};
  for (const [brand, cfg] of Object.entries(DEFAULT_BRAND_CONFIG)) {
    brandConfig[brand] = {
      ordered: [...cfg.ordered],
      wanted: [...cfg.wanted],
      asin: [...cfg.asin],
    };
  }

  return {
    name: overrides?.name ?? "",
    id: overrides?.id ?? "",
    submission_limit: overrides?.submission_limit ?? 10,
    stages: {
      stage1: true,
      stage2: true,
    },
    fields,
    brandConfig,
    restrictions: {
      brands: [],
      platforms: [],
      dealTypes: [],
    },
  };
}

/**
 * Migration fallback for existing forms created before custom field config existed:
 * defaults to the full Stage 1 catalog (and Stage 2 catalog for post-delivery)
 * so existing links continue working seamlessly.
 */
export function getLegacyFallbackConfig(form: {
  id: string;
  name: string;
  submission_limit: number;
}): FormConfig {
  return getDefaultFormConfig({
    id: form.id,
    name: form.name,
    submission_limit: form.submission_limit,
  });
}

export const CONFIG_FIELD_KEY = "__config__";

export function extractFormConfig(
  form: { id: string; name: string; submission_limit: number },
  formFields: Array<{ key: string; options: unknown }> | null | undefined
): FormConfig {
  const configRow = formFields?.find((f) => f.key === CONFIG_FIELD_KEY);
  if (configRow?.options) {
    const parsed = formConfigSchema.safeParse({
      ...(typeof configRow.options === "object" ? configRow.options : {}),
      id: form.id,
      name: form.name,
      submission_limit: form.submission_limit,
    });
    if (parsed.success) {
      return parsed.data;
    }
  }
  return getLegacyFallbackConfig(form);
}

export function resolveStaticFieldOptions(
  field: CatalogField,
  config: FormConfig
): string[] {
  const entry = config.fields[field.key];
  const baseOptions = entry?.options ?? field.defaultOptions ?? [];

  if (field.key === "brand" && config.restrictions?.brands && config.restrictions.brands.length > 0) {
    const allowed = new Set(config.restrictions.brands);
    return baseOptions.filter((opt) => allowed.has(opt));
  }
  if (field.key === "platform" && config.restrictions?.platforms && config.restrictions.platforms.length > 0) {
    const allowed = new Set(config.restrictions.platforms);
    return baseOptions.filter((opt) => allowed.has(opt));
  }
  if (field.key === "deal_type" && config.restrictions?.dealTypes && config.restrictions.dealTypes.length > 0) {
    const allowed = new Set(config.restrictions.dealTypes);
    return baseOptions.filter((opt) => allowed.has(opt));
  }

  return baseOptions;
}

export function buildSubmissionSchema(config: FormConfig, stage: FieldStage = 1) {
  const stageEnabled = stage === 1 ? config.stages.stage1 : config.stages.stage2;
  if (!stageEnabled) {
    return z.object({});
  }

  const shape: Record<string, z.ZodTypeAny> = {};
  const enabledBrandDependentFields: CatalogField[] = [];

  for (const field of FORM_FIELD_CATALOG) {
    if (field.stage !== stage) continue;

    const entry = config.fields[field.key];
    if (!entry?.enabled) continue;

    const isRequired = field.allowRequiredOverride
      ? entry.required
      : field.defaultRequired;

    if (field.dependsOn === "brand") {
      enabledBrandDependentFields.push(field);
    }

    switch (field.type) {
      case "checkbox": {
        const allowedOptions = resolveStaticFieldOptions(field, config);
        let schema = z.array(z.string());
        if (isRequired) {
          const minItems = field.validation?.minItems ?? 1;
          schema = schema.min(
            minItems,
            `Please check at least ${minItems} option${minItems > 1 ? "s" : ""} for ${field.label}.`
          );
        }
        shape[field.key] = schema.refine(
          (vals) => allowedOptions.length === 0 || vals.every((v) => allowedOptions.includes(v)),
          `${field.label} contains an invalid selection.`
        );
        break;
      }

      case "short_text":
      case "file": {
        if (isRequired) {
          shape[field.key] = z.string().min(1, `${field.label} is required.`);
        } else {
          shape[field.key] = z.string().optional().default("");
        }
        break;
      }

      case "phone": {
        if (isRequired) {
          shape[field.key] = z
            .string()
            .regex(
              PHONE_REGEX,
              field.validation?.patternMessage ?? `${field.label} must be between 10 and 15 digits.`
            );
        } else {
          shape[field.key] = z
            .string()
            .optional()
            .default("")
            .refine(
              (val) => !val || PHONE_REGEX.test(val),
              field.validation?.patternMessage ?? `${field.label} must be between 10 and 15 digits.`
            );
        }
        break;
      }

      case "url": {
        if (isRequired) {
          shape[field.key] = z
            .string()
            .url(`${field.label} must be a valid URL.`)
            .refine(
              (url) => url.startsWith("https://"),
              `${field.label} must be a valid https:// URL.`
            );
        } else {
          shape[field.key] = z
            .string()
            .optional()
            .default("")
            .refine((val) => {
              if (!val) return true;
              try {
                const parsed = new URL(val);
                return parsed.protocol === "https:";
              } catch {
                return false;
              }
            }, `${field.label} must be a valid https:// URL.`);
        }
        break;
      }

      case "number": {
        if (isRequired) {
          shape[field.key] = z.coerce
            .number()
            .positive(`${field.label} must be greater than 0.`);
        } else {
          shape[field.key] = z.preprocess(
            (val) => (val === "" || val === null || val === undefined ? undefined : val),
            z.coerce
              .number()
              .positive(`${field.label} must be greater than 0.`)
              .optional()
          );
        }
        break;
      }

      case "select": {
        let allowedOptions: string[];
        if (field.dependsOn === "brand" && field.brandKind) {
          const kind = field.brandKind;
          const allowedBrands =
            config.restrictions?.brands && config.restrictions.brands.length > 0
              ? config.restrictions.brands
              : Object.keys(config.brandConfig);
          const allValues = new Set<string>();
          for (const b of allowedBrands) {
            for (const item of config.brandConfig[b]?.[kind] ?? []) {
              allValues.add(item);
            }
          }
          allowedOptions = Array.from(allValues);
        } else {
          allowedOptions = resolveStaticFieldOptions(field, config);
        }

        if (isRequired) {
          shape[field.key] = z
            .string()
            .min(1, `${field.label} is required.`)
            .refine(
              (val) => allowedOptions.length === 0 || allowedOptions.includes(val),
              `Invalid option selected for ${field.label}.`
            );
        } else {
          shape[field.key] = z
            .string()
            .optional()
            .default("")
            .refine(
              (val) => !val || allowedOptions.length === 0 || allowedOptions.includes(val),
              `Invalid option selected for ${field.label}.`
            );
        }
        break;
      }
    }
  }

  return z.object(shape).superRefine((answers, ctx) => {
    if (stage !== 1 || enabledBrandDependentFields.length === 0) return;

    const brandEntry = config.fields["brand"];
    if (!brandEntry?.enabled) return;

    const selectedBrand = answers["brand"];
    if (typeof selectedBrand !== "string" || !selectedBrand) return;

    const brandProducts = config.brandConfig[selectedBrand];
    if (!brandProducts) return;

    for (const field of enabledBrandDependentFields) {
      if (!field.brandKind) continue;
      const value = answers[field.key];
      if (typeof value !== "string" || !value) continue;

      const validForBrand = brandProducts[field.brandKind] ?? [];
      if (!validForBrand.includes(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [field.key],
          message: `"${value}" is not a valid ${field.label} for ${selectedBrand}.`,
        });
      }
    }
  });
}

// Default full-catalog schemas (kept for convenience / legacy compatibility)
export const stage1Schema = buildSubmissionSchema(getDefaultFormConfig(), 1);
export const stage2Schema = buildSubmissionSchema(getDefaultFormConfig(), 2);
