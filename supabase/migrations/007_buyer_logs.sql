-- ============================================================================
-- Fantastic 2.0 — Admin Buyers Log (Live Event / Webhook Activity Stream)
-- Tracks: buyer registration, Phase 1 & Phase 2 form submissions,
--         Phase 1 & Phase 2 approvals, Paid, and Rejected events.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.buyer_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  buyer_name text,
  buyer_email text,
  event_type text NOT NULL CHECK (
    event_type IN (
      'buyer_registered',
      'order_submitted_phase1',
      'order_submitted_phase2',
      'phase1_approved',
      'phase2_approved',
      'order_paid',
      'order_rejected'
    )
  ),
  order_id uuid,
  asin text,
  brand_name text,
  product_name text,
  order_amount numeric,
  details text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_buyer_logs_created_at
  ON public.buyer_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_buyer_logs_event_type
  ON public.buyer_logs (event_type, created_at DESC);

ALTER TABLE public.buyer_logs ENABLE ROW LEVEL SECURITY;

-- Buyers can log their own events; staff can log approval/payment/rejection events
DROP POLICY IF EXISTS "Buyers and staff can insert buyer logs" ON public.buyer_logs;
CREATE POLICY "Buyers and staff can insert buyer logs"
  ON public.buyer_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    buyer_id = auth.uid()
    OR public.is_staff()
  );

-- Only Admins can read buyer logs
DROP POLICY IF EXISTS "Admins can view all buyer logs" ON public.buyer_logs;
CREATE POLICY "Admins can view all buyer logs"
  ON public.buyer_logs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE id = auth.uid()
        AND role::text = 'admin'
    )
  );

-- Enable live Realtime on buyer_logs
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'buyer_logs'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.buyer_logs;
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
