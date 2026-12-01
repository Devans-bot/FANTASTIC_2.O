-- Add Google Sheets sync tracking columns to orders
alter table orders
  add column if not exists sheet_sync_status text not null default 'pending'
    check (sheet_sync_status in ('pending', 'synced', 'failed')),
  add column if not exists sheet_synced_at timestamptz,
  add column if not exists sheet_sync_error text;
