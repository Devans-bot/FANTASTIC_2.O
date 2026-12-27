-- ============================================================================
-- Fantastic 2.0 — Rejection Note Column
-- Stores the mandatory note written by Admin/Employee when rejecting an order.
-- ============================================================================

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS rejection_note text;
