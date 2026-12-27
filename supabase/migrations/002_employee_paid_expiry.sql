-- ============================================================================
-- Fantastic 2.0 — Feature Update Migration
-- Adds:
--   1. 'employee' role support on public.profiles
--   2. Paid tracking (is_paid, paid_at, paid_by) + irreversible DB guard
--   3. 20-day Phase 2 reminder tracking (phase2_reminder_sent_at)
--   4. 90-day expiry tracking (expires_at) on completed orders
--   5. Helper function & RLS policies granting employees staff access
-- ============================================================================

-- 1. Allow 'employee' in public.user_role enum
ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'employee';

-- 2. Add Paid, Reminder, and 90-day Expiry columns to public.orders
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS is_paid boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS paid_at timestamptz,
  ADD COLUMN IF NOT EXISTS paid_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS phase2_reminder_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS expires_at timestamptz;

-- Backfill expires_at for existing completed orders (90 days after completed_at)
UPDATE public.orders
SET expires_at = COALESCE(completed_at, submitted_at, now()) + interval '90 days'
WHERE status = 'completed' AND expires_at IS NULL;

-- Helpful indexes for cron jobs and status queries
CREATE INDEX IF NOT EXISTS idx_orders_status_is_paid
  ON public.orders (status, is_paid);

CREATE INDEX IF NOT EXISTS idx_orders_expires_at
  ON public.orders (expires_at)
  WHERE expires_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_orders_phase2_reminder
  ON public.orders (submitted_at)
  WHERE phase2_submitted_at IS NULL AND phase2_reminder_sent_at IS NULL;

-- 3. Trigger: enforce irreversible is_paid = true and auto-set expires_at on completion
CREATE OR REPLACE FUNCTION public.enforce_order_paid_and_expiry()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  -- Once marked paid, cannot be reverted to unpaid
  IF OLD.is_paid = true AND NEW.is_paid = false THEN
    RAISE EXCEPTION 'Paid status cannot be reverted once marked as paid.';
  END IF;

  -- When transitioning to completed, set 90-day expiry if not already provided
  IF NEW.status = 'completed' AND (OLD.status IS DISTINCT FROM 'completed') AND NEW.expires_at IS NULL THEN
    NEW.expires_at := COALESCE(NEW.completed_at, now()) + interval '90 days';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_order_paid_and_expiry ON public.orders;
CREATE TRIGGER trg_enforce_order_paid_and_expiry
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_order_paid_and_expiry();

-- 4. Staff helper function (returns true for both 'admin' and 'employee')
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role::text IN ('admin', 'employee')
  );
$$;

-- 5. Grant 'employee' the same staff RLS policies as 'admin' on catalog, orders, and screenshots
--    (profiles management remains admin-only via Service Role API routes)

-- Brands
DROP POLICY IF EXISTS "Staff full access to brands" ON public.brands;
CREATE POLICY "Staff full access to brands"
  ON public.brands
  FOR ALL
  TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

-- Products
DROP POLICY IF EXISTS "Staff full access to products" ON public.products;
CREATE POLICY "Staff full access to products"
  ON public.products
  FOR ALL
  TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

-- ASIN Orders
DROP POLICY IF EXISTS "Staff full access to asin_orders" ON public.asin_orders;
CREATE POLICY "Staff full access to asin_orders"
  ON public.asin_orders
  FOR ALL
  TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

-- Form Options
DROP POLICY IF EXISTS "Staff full access to form_options" ON public.form_options;
CREATE POLICY "Staff full access to form_options"
  ON public.form_options
  FOR ALL
  TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

-- Orders
DROP POLICY IF EXISTS "Staff full access to orders" ON public.orders;
CREATE POLICY "Staff full access to orders"
  ON public.orders
  FOR ALL
  TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

-- Storage: order-screenshots bucket read/delete for staff
DROP POLICY IF EXISTS "Staff can view order screenshots" ON storage.objects;
CREATE POLICY "Staff can view order screenshots"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'order-screenshots' AND public.is_staff());

DROP POLICY IF EXISTS "Staff can delete order screenshots" ON storage.objects;
CREATE POLICY "Staff can delete order screenshots"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'order-screenshots' AND public.is_staff());
