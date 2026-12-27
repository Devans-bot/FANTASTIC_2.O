-- ============================================================================
-- Fantastic 2.0 — Staff Activity / Audit Log Migration
-- Tracks: Phase 1 approvals, Phase 2 approvals, Rejections, Mark Paid,
--         and Employee Invite / Remove actions.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email text,
  actor_name text,
  actor_role text NOT NULL CHECK (actor_role IN ('admin', 'employee')),
  action text NOT NULL CHECK (
    action IN (
      'approve_phase1',
      'approve_phase2',
      'reject_order',
      'mark_paid',
      'invite_employee',
      'remove_employee'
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

CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at
  ON public.activity_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_activity_logs_actor_created
  ON public.activity_logs (actor_id, created_at DESC);

ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Append-only: Admin and Employee can insert their own activity records
DROP POLICY IF EXISTS "Staff can insert own activity logs" ON public.activity_logs;
CREATE POLICY "Staff can insert own activity logs"
  ON public.activity_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_staff()
    AND actor_id = auth.uid()
  );

-- Read-only for Admins only
DROP POLICY IF EXISTS "Admins can view all activity logs" ON public.activity_logs;
CREATE POLICY "Admins can view all activity logs"
  ON public.activity_logs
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
