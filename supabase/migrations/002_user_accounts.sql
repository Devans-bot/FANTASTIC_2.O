-- 1. Add nullable, indexed user_id to orders
alter table orders
  add column if not exists user_id uuid references auth.users(id);

create index if not exists orders_user_id_idx on orders(user_id);

-- 2. Enable RLS on orders and order_files
alter table orders enable row level security;
alter table order_files enable row level security;

-- Drop overly broad authenticated policies from 001_initial_schema.sql
drop policy if exists "Allow admin full access orders" on orders;
drop policy if exists "Allow admin full access order_files" on order_files;
drop policy if exists "Allow public select order_files" on order_files;

-- 3. Strict RLS policies for orders
create policy "Users select own orders or admin"
  on orders for select
  to authenticated
  using (
    user_id = auth.uid()
    or auth.uid() = 'b0c60d4e-fce8-472d-9b6a-922cb2b0615d'::uuid
  );

create policy "Users update own orders or admin"
  on orders for update
  to authenticated
  using (
    user_id = auth.uid()
    or auth.uid() = 'b0c60d4e-fce8-472d-9b6a-922cb2b0615d'::uuid
  )
  with check (
    user_id = auth.uid()
    or auth.uid() = 'b0c60d4e-fce8-472d-9b6a-922cb2b0615d'::uuid
  );

create policy "Admin delete orders"
  on orders for delete
  to authenticated
  using (auth.uid() = 'b0c60d4e-fce8-472d-9b6a-922cb2b0615d'::uuid);

-- 4. Strict RLS policies for order_files
create policy "Users select own order_files or admin"
  on order_files for select
  to authenticated
  using (
    auth.uid() = 'b0c60d4e-fce8-472d-9b6a-922cb2b0615d'::uuid
    or exists (
      select 1 from orders o
      where o.id = order_files.order_id
        and o.user_id = auth.uid()
    )
  );

create policy "Users insert own order_files or admin"
  on order_files for insert
  to authenticated
  with check (
    auth.uid() = 'b0c60d4e-fce8-472d-9b6a-922cb2b0615d'::uuid
    or exists (
      select 1 from orders o
      where o.id = order_files.order_id
        and o.user_id = auth.uid()
    )
  );

-- 5. Trigger enforcing immutability of answers and status gate for stage2
create or replace function enforce_order_user_update_rules()
returns trigger
language plpgsql
security definer
as $$
begin
  -- Service-role (auth.uid() is null) and designated admin UUID bypass user restrictions
  if auth.uid() is not null and auth.uid() <> 'b0c60d4e-fce8-472d-9b6a-922cb2b0615d'::uuid then
    if OLD.answers is not null and NEW.answers is distinct from OLD.answers then
      raise exception 'Stage 1 answers cannot be modified once submitted.';
    end if;

    if NEW.stage2 is distinct from OLD.stage2 and OLD.status <> 'approved' then
      raise exception 'Stage 2 cannot be updated unless order status is approved.';
    end if;

    if NEW.status is distinct from OLD.status
       or NEW.form_id is distinct from OLD.form_id
       or NEW.access_token is distinct from OLD.access_token
       or (OLD.user_id is not null and NEW.user_id is distinct from OLD.user_id) then
      raise exception 'Protected order columns cannot be modified by user.';
    end if;
  end if;

  return NEW;
end;
$$;

drop trigger if exists trg_enforce_order_user_update_rules on orders;
create trigger trg_enforce_order_user_update_rules
  before update on orders
  for each row
  execute function enforce_order_user_update_rules();

-- 6. Update submit_order to attach auth.uid() when logged in (null for anonymous)
create or replace function submit_order(p_form_id text, p_answers jsonb)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_form forms%rowtype;
  v_order_id uuid;
  v_token text;
begin
  select * into v_form from forms where id = p_form_id for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if v_form.submitted_count >= v_form.submission_limit then
    return jsonb_build_object('status', 'full');
  end if;

  v_token := encode(gen_random_bytes(24), 'hex');
  insert into orders (form_id, access_token, answers, user_id)
  values (p_form_id, v_token, p_answers, auth.uid())
  returning id into v_order_id;

  update forms set submitted_count = submitted_count + 1 where id = p_form_id;

  return jsonb_build_object('status', 'ok', 'order_id', v_order_id, 'token', v_token);
end;
$$;
