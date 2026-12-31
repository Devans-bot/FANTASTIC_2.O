-- ============================================================================
-- Fantastic 2.0 — Buyer Order ID Field (order_number)
-- Stores the buyer's marketplace Order ID entered in Phase 1.
-- ============================================================================

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS order_number text;

NOTIFY pgrst, 'reload schema';
