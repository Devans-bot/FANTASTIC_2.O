export type UserRole = "admin" | "buyer";

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  role: UserRole;
  created_at: string;
}

export interface Brand {
  id: string;
  name: string;
  is_hidden: boolean;
  created_at: string;
}

export interface Product {
  id: string;
  brand_id: string;
  name: string;
  is_hidden: boolean;
  created_at: string;
}

export interface AsinOrder {
  id: string;
  product_id: string;
  asin: string;
  submission_limit: number;
  submission_count: number;
  is_hidden: boolean;
  created_by: string | null;
  created_at: string;
}

export interface AsinOrderWithRelations {
  id: string;
  asin: string;
  submission_limit: number;
  submission_count: number;
  is_hidden: boolean;
  created_at: string;
  products: {
    id: string;
    name: string;
    is_hidden: boolean;
    brands: {
      id: string;
      name: string;
      is_hidden: boolean;
    } | null;
  } | null;
}

export type FormOptionKind = "platform" | "deal_type" | "manager";

export interface FormOption {
  id: string;
  kind: FormOptionKind;
  label: string;
  is_hidden: boolean;
  sort_order: number;
}

export type OrderStatus = "pending" | "approved" | "completed";

export interface Order {
  id: string;
  buyer_id: string;
  asin_order_id: string;
  brand_id: string;
  product_ordered_id: string;
  product_wanted_id: string;
  platform_id: string;
  deal_type_id: string;
  manager_id: string;
  profile_name: string;
  order_amount: number;
  contact_number: string;
  order_link: string;
  order_id_screenshot_path: string;
  delivered_screenshot_path: string | null;
  live_review_screenshot_path: string | null;
  live_review_link: string | null;
  seller_feedback_screenshot_path: string | null;
  phase2_submitted_at: string | null;
  status: OrderStatus;
  submitted_at: string;
  approved_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface OpenAsinOption {
  id: string;
  asin: string;
  product_id: string;
  products: {
    name: string;
  } | null;
}

export interface BuyerOrderSummary {
  id: string;
  profile_name: string;
  order_amount: number;
  status: OrderStatus;
  submitted_at: string;
  approved_at: string | null;
  completed_at: string | null;
  phase2_submitted_at: string | null;
  asin: string;
  brand_name: string;
  product_wanted_name: string;
}

export interface BuyerOrderDetail {
  id: string;
  buyer_id: string;
  profile_name: string;
  order_amount: number;
  contact_number: string;
  order_link: string;
  order_id_screenshot_path: string;
  signedScreenshotUrl: string | null;
  delivered_screenshot_path: string | null;
  signedDeliveredUrl: string | null;
  live_review_screenshot_path: string | null;
  signedLiveReviewUrl: string | null;
  live_review_link: string | null;
  seller_feedback_screenshot_path: string | null;
  signedSellerFeedbackUrl: string | null;
  phase2_submitted_at: string | null;
  status: OrderStatus;
  submitted_at: string;
  approved_at: string | null;
  completed_at: string | null;
  asin: string;
  brand_name: string;
  product_ordered_name: string;
  product_wanted_name: string;
  platform_label: string;
  deal_type_label: string;
  manager_label: string;
}

export type SubmitPhase1OrderFailureReason =
  | "limit_reached"
  | "already_submitted"
  | "invalid_selection"
  | "invalid_input"
  | "not_authenticated";

export type SubmitPhase1OrderResult =
  | { ok: true; order_id: string }
  | { ok: false; reason: SubmitPhase1OrderFailureReason };

export interface AdminOrderItem {
  id: string;
  buyer_id: string;
  buyer_name: string | null;
  buyer_email: string | null;
  profile_name: string;
  order_amount: number;
  contact_number: string;
  order_link: string;
  order_id_screenshot_path: string;
  delivered_screenshot_path: string | null;
  live_review_screenshot_path: string | null;
  live_review_link: string | null;
  seller_feedback_screenshot_path: string | null;
  phase2_submitted_at: string | null;
  status: OrderStatus;
  submitted_at: string;
  approved_at: string | null;
  completed_at: string | null;
  asin: string;
  brand_name: string;
  product_ordered_name: string;
  product_wanted_name: string;
  platform_label: string;
  deal_type_label: string;
  manager_label: string;
}
