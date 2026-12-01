-- Table to track forms sent/assigned by admin to existing users
create table if not exists form_assignments (
  id uuid primary key default gen_random_uuid(),
  form_id text not null references forms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  assigned_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (form_id, user_id)
);

create index if not exists form_assignments_user_id_idx on form_assignments(user_id);

alter table form_assignments enable row level security;

create policy "Users select own form_assignments or admin"
  on form_assignments for select
  to authenticated
  using (
    user_id = auth.uid()
    or auth.uid() = 'b0c60d4e-fce8-472d-9b6a-922cb2b0615d'::uuid
  );

create policy "Admin manage form_assignments"
  on form_assignments for all
  to authenticated
  using (auth.uid() = 'b0c60d4e-fce8-472d-9b6a-922cb2b0615d'::uuid)
  with check (auth.uid() = 'b0c60d4e-fce8-472d-9b6a-922cb2b0615d'::uuid);
