-- ============================================================================
-- Fantastic 2.0 — Rejected Order Status, Phase Tracking & Slot Re-Opening
-- 1. Adds 'rejected' status + rejected_phase (1 or 2) + rejected_at
-- 2. Automatically decrements asin_orders.submission_count when an order is
--    rejected so freed slots automatically re-open the ASIN for new buyers!
-- ============================================================================

ALTER TYPE public.order_status ADD VALUE IF NOT EXISTS 'rejected';

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS rejected_phase smallint CHECK (rejected_phase IN (1, 2)),
  ADD COLUMN IF NOT EXISTS rejected_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_orders_rejected_phase
  ON public.orders (status, rejected_phase)
  WHERE rejected_phase IS NOT NULL;

-- Automatically free up the ASIN slot when an order is marked 'rejected'
CREATE OR REPLACE FUNCTION public.handle_order_rejection_slot()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status::text = 'rejected' AND OLD.status::text IS DISTINCT FROM 'rejected' THEN
    UPDATE public.asin_orders
    SET submission_count = GREATEST(submission_count - 1, 0)
    WHERE id = NEW.asin_order_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_handle_order_rejection_slot ON public.orders;
CREATE TRIGGER trg_handle_order_rejection_slot
  AFTER UPDATE OF status ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_order_rejection_slot();
