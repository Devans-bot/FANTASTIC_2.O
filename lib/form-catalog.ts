export type FieldType =
  | "short_text"
  | "number"
  | "url"
  | "phone"
  | "checkbox"
  | "select"
  | "file";

export type FieldStage = 1 | 2;

export type FieldSection = "profile" | "product" | "order" | "post_delivery";

export type BrandOptionKind = "ordered" | "wanted" | "asin";

export interface FieldValidationRule {
  minItems?: number;
  positive?: boolean;
  pattern?: RegExp;
  patternMessage?: string;
  httpsOnly?: boolean;
}

export interface CatalogField {
  key: string;
  label: string;
  type: FieldType;
  stage: FieldStage;
  section: FieldSection;
  defaultRequired: boolean;
  allowRequiredOverride: boolean;
  defaultOptions?: string[];
  dependsOn?: "brand";
  brandKind?: BrandOptionKind;
  placeholder?: string;
  validation?: FieldValidationRule;
}

export const SECTION_LABELS: Record<FieldSection, string> = {
  profile: "Profile Information",
  product: "Product Details",
  order: "Order & Manager",
  post_delivery: "Post-Delivery (Stage 2)",
};

export const STAGE_SECTIONS: Record<FieldStage, FieldSection[]> = {
  1: ["profile", "product", "order"],
  2: ["post_delivery"],
};

export type BrandProductConfig = {
  ordered: string[];
  wanted: string[];
  asin: string[];
};

export const DEFAULT_BRAND_CONFIG: Record<string, BrandProductConfig> = {
  "Brand A": {
    ordered: ["Wireless Mouse A1", "Mechanical Keyboard A2"],
    wanted: ["Gaming Headset W1", "Webcam W2"],
    asin: ["B08N5WRWNW", "B09X6XYZ12"],
  },
  "Brand B": {
    ordered: ["Bluetooth Speaker B1", "Power Bank B2"],
    wanted: ["Phone Stand W1"],
    asin: ["B07ZABC123"],
  },
  "Brand C": {
    ordered: ["Smart Watch C1"],
    wanted: ["Fitness Band W1"],
    asin: ["B09M9XYZ99"],
  },
};

export const PHONE_REGEX = /^\d{10,15}$/;

export const FORM_FIELD_CATALOG: readonly CatalogField[] = [
  // Stage 1 — Profile
  {
    key: "mail_confirm",
    label: "Mail Confirmation",
    type: "checkbox",
    stage: 1,
    section: "profile",
    defaultRequired: true,
    allowRequiredOverride: true,
    defaultOptions: ["Confirm email receipt", "Confirm newsletter/updates"],
    validation: {
      minItems: 1,
    },
  },
  {
    key: "your_name",
    label: "Your Name",
    type: "short_text",
    stage: 1,
    section: "profile",
    defaultRequired: true,
    allowRequiredOverride: false,
    placeholder: "Enter your full name",
  },
  {
    key: "profile_name",
    label: "Profile Name",
    type: "short_text",
    stage: 1,
    section: "profile",
    defaultRequired: true,
    allowRequiredOverride: false,
    placeholder: "Enter reviewer profile name",
  },
  {
    key: "brand",
    label: "Brand",
    type: "select",
    stage: 1,
    section: "profile",
    defaultRequired: true,
    allowRequiredOverride: true,
    defaultOptions: ["Brand A", "Brand B", "Brand C"],
  },

  // Stage 1 — Product
  {
    key: "product_ordered",
    label: "Product Ordered",
    type: "select",
    stage: 1,
    section: "product",
    defaultRequired: true,
    allowRequiredOverride: true,
    dependsOn: "brand",
    brandKind: "ordered",
  },
  {
    key: "product_wanted",
    label: "Product Wanted",
    type: "select",
    stage: 1,
    section: "product",
    defaultRequired: true,
    allowRequiredOverride: true,
    dependsOn: "brand",
    brandKind: "wanted",
  },
  {
    key: "asin",
    label: "ASIN",
    type: "select",
    stage: 1,
    section: "product",
    defaultRequired: true,
    allowRequiredOverride: true,
    dependsOn: "brand",
    brandKind: "asin",
  },
  {
    key: "platform",
    label: "Platform",
    type: "select",
    stage: 1,
    section: "product",
    defaultRequired: true,
    allowRequiredOverride: true,
    defaultOptions: ["Amazon US", "Amazon UK", "Amazon DE", "Amazon CA"],
  },
  {
    key: "deal_type",
    label: "Deal Type",
    type: "select",
    stage: 1,
    section: "product",
    defaultRequired: true,
    allowRequiredOverride: true,
    defaultOptions: ["Rebate", "Free Sample", "Discount"],
  },
  {
    key: "order_amount",
    label: "Order Amount ($)",
    type: "number",
    stage: 1,
    section: "product",
    defaultRequired: true,
    allowRequiredOverride: true,
    placeholder: "0.00",
    validation: {
      positive: true,
    },
  },

  // Stage 1 — Order & Manager
  {
    key: "manager",
    label: "Manager",
    type: "select",
    stage: 1,
    section: "order",
    defaultRequired: true,
    allowRequiredOverride: true,
    defaultOptions: ["Manager 1", "Manager 2", "Manager 3"],
  },
  {
    key: "contact_number",
    label: "Contact Number",
    type: "phone",
    stage: 1,
    section: "order",
    defaultRequired: true,
    allowRequiredOverride: true,
    placeholder: "e.g. 1234567890",
    validation: {
      pattern: PHONE_REGEX,
      patternMessage: "Contact number must be between 10 and 15 digits.",
    },
  },
  {
    key: "order_link",
    label: "Order Link",
    type: "url",
    stage: 1,
    section: "order",
    defaultRequired: true,
    allowRequiredOverride: true,
    placeholder: "https://...",
    validation: {
      httpsOnly: true,
    },
  },
  {
    key: "order_id_screenshot",
    label: "Order ID Screenshot",
    type: "file",
    stage: 1,
    section: "order",
    defaultRequired: true,
    allowRequiredOverride: true,
  },

  // Stage 2 — Post-Delivery
  {
    key: "delivered_screenshot",
    label: "Delivered Screenshot",
    type: "file",
    stage: 2,
    section: "post_delivery",
    defaultRequired: true,
    allowRequiredOverride: true,
  },
  {
    key: "live_review_screenshot",
    label: "Live Review Screenshot",
    type: "file",
    stage: 2,
    section: "post_delivery",
    defaultRequired: true,
    allowRequiredOverride: true,
  },
  {
    key: "live_review_link",
    label: "Live Review Link",
    type: "url",
    stage: 2,
    section: "post_delivery",
    defaultRequired: true,
    allowRequiredOverride: true,
    placeholder: "https://amazon.com/review/...",
    validation: {
      httpsOnly: true,
    },
  },
  {
    key: "seller_feedback_screenshot",
    label: "Seller Feedback Screenshot",
    type: "file",
    stage: 2,
    section: "post_delivery",
    defaultRequired: true,
    allowRequiredOverride: true,
  },
] as const;

export const CATALOG_BY_KEY: Record<string, CatalogField> = Object.fromEntries(
  FORM_FIELD_CATALOG.map((field) => [field.key, field])
);

export function getCatalogFieldsByStage(stage: FieldStage): CatalogField[] {
  return FORM_FIELD_CATALOG.filter((f) => f.stage === stage);
}

export function getCatalogFieldsBySection(section: FieldSection): CatalogField[] {
  return FORM_FIELD_CATALOG.filter((f) => f.section === section);
}
