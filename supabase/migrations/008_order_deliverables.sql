-- ============================================================================
-- Fantastic 2.0 — Deliverables Field on Orders
-- Options: Review, Rating, Only Order
-- ============================================================================

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS deliverables text;

NOTIFY pgrst, 'reload schema';
