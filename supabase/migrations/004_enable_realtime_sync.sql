-- ============================================================================
-- Fantastic 2.0 — Enable Live Supabase Realtime Sync Across All Portals
-- Ensures Admin, Employee, and Buyer receive instant postgres_changes events.
-- ============================================================================

-- Allow filtered DELETE events (e.g., buyer_id=eq.<uid> when an order is rejected)
ALTER TABLE public.orders REPLICA IDENTITY FULL;

-- Idempotently add all synced tables to the supabase_realtime publication
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'orders',
    'asin_orders',
    'brands',
    'products',
    'form_options',
    'profiles',
    'activity_logs'
  ]
  LOOP
    IF EXISTS (
      SELECT 1
      FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = tbl
    ) AND NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;
