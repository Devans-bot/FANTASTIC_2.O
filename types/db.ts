export type UserRole = "admin" | "employee" | "buyer";
export type StaffRole = "admin" | "employee";

export interface EmployeeProfile {
  id: string;
  email: string;
  full_name: string | null;
  created_at: string;
  joined_at?: string | null;
  last_sign_in_at?: string | null;
  last_active_at?: string | null;
}

export type ActivityAction =
  | "approve_phase1"
  | "approve_phase2"
  | "reject_order"
  | "mark_paid"
  | "invite_employee"
  | "remove_employee";

export interface ActivityLogItem {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  actor_name: string | null;
  actor_role: StaffRole;
  action: ActivityAction;
  order_id: string | null;
  asin: string | null;
  brand_name: string | null;
  product_name: string | null;
  order_amount: number | null;
  details: string | null;
  created_at: string;
}

export type BuyerLogEventType =
  | "buyer_registered"
  | "order_submitted_phase1"
  | "order_submitted_phase2"
  | "phase1_approved"
  | "phase2_approved"
  | "order_paid"
  | "order_rejected";

export interface BuyerLogItem {
  id: string;
  buyer_id: string | null;
  buyer_name: string | null;
  buyer_email: string | null;
  event_type: BuyerLogEventType;
  order_id: string | null;
  asin: string | null;
  brand_name: string | null;
  product_name: string | null;
  order_amount: number | null;
  details: string | null;
  created_at: string;
}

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

export type OrderStatus = "pending" | "approved" | "completed" | "rejected";

export interface Order {
  id: string;
  buyer_id: string;
  asin_order_id: string;
  brand_id: string;
  product_ordered_id: string;
  product_wanted_id: string;
  platform_id: string;
  deal_type_id: string;
  deliverables?: string | null;
  manager_id: string;
  profile_name: string;
  order_amount: number;
  contact_number: string;
  order_number?: string | null;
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
  rejected_phase?: 1 | 2 | null;
  rejected_at?: string | null;
  rejection_note?: string | null;
  is_paid: boolean;
  paid_at: string | null;
  paid_by: string | null;
  phase2_reminder_sent_at: string | null;
  expires_at: string | null;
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
  rejected_phase?: 1 | 2 | null;
  rejected_at?: string | null;
  rejection_note?: string | null;
  is_paid?: boolean;
  paid_at?: string | null;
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
  order_number?: string | null;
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
  rejected_phase?: 1 | 2 | null;
  rejected_at?: string | null;
  rejection_note?: string | null;
  is_paid?: boolean;
  paid_at?: string | null;
  asin: string;
  brand_name: string;
  product_ordered_name: string;
  product_wanted_name: string;
  platform_label: string;
  deal_type_label: string;
  deliverables?: string | null;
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
  contact_number: string | null;
  order_number?: string | null;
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
  rejected_phase?: 1 | 2 | null;
  rejected_at?: string | null;
  rejection_note?: string | null;
  is_paid: boolean;
  paid_at: string | null;
  expires_at: string | null;
  asin: string;
  brand_name: string;
  product_ordered_name: string;
  product_wanted_name: string;
  platform_label: string;
  deal_type_label: string;
  deliverables?: string | null;
  manager_label: string;
}
