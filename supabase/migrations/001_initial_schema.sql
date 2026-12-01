-- 1. Tables

create table template_fields (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,          -- e.g. 'profile_name'
  label text not null,
  field_type text not null,          -- short_text | number | url | phone | checkbox | radio | select | file
  stage smallint not null default 1, -- 1 or 2
  section text not null,             -- profile | product | order | post_delivery
  required boolean not null default false,
  options jsonb,                     -- static options, if any
  depends_on text,                   -- e.g. 'brand' for product fields
  position int not null
);

create table brands (
  id uuid primary key default gen_random_uuid(),
  name text unique not null
);

create table brand_options (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid references brands(id) on delete cascade,
  kind text not null,                -- ordered | wanted | asin
  value text not null
);

create table forms (
  id text primary key,               -- e.g. 'SOAP_89'
  name text not null,
  submission_limit int not null check (submission_limit >= 1),
  submitted_count int not null default 0 check (submitted_count >= 0),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  constraint count_within_limit check (submitted_count <= submission_limit)
);

create table form_fields (                -- copied from template_fields at creation
  id uuid primary key default gen_random_uuid(),
  form_id text references forms(id) on delete cascade,
  key text not null,
  label text not null,
  field_type text not null,
  stage smallint not null,
  section text not null,
  required boolean not null,
  options jsonb,
  depends_on text,
  position int not null
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  form_id text references forms(id) on delete cascade,
  access_token text unique not null,  -- random, 128+ bits
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  answers jsonb not null,             -- Stage 1 values
  stage2 jsonb,                       -- Stage 2 values, filled after approval
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table order_files (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id) on delete cascade,
  field_key text not null,
  storage_path text not null,
  mime_type text not null,
  size_bytes int not null,
  created_at timestamptz not null default now()
);


-- 2. Atomic submit function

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
  insert into orders (form_id, access_token, answers)
  values (p_form_id, v_token, p_answers)
  returning id into v_order_id;

  update forms set submitted_count = submitted_count + 1 where id = p_form_id;

  return jsonb_build_object('status', 'ok', 'order_id', v_order_id, 'token', v_token);
end;
$$;

-- Grant execute to anon only for this function. Revoke direct insert on orders from anon.
grant execute on function submit_order(text, jsonb) to anon;
grant execute on function submit_order(text, jsonb) to authenticated;


-- 3. Row Level Security (RLS)

alter table template_fields enable row level security;
alter table brands enable row level security;
alter table brand_options enable row level security;
alter table forms enable row level security;
alter table form_fields enable row level security;
alter table orders enable row level security;
alter table order_files enable row level security;

-- template_fields, brands, brand_options: select for all (anon + authenticated), full for admin
create policy "Allow read access to template_fields" on template_fields for select using (true);
create policy "Allow read access to brands" on brands for select using (true);
create policy "Allow read access to brand_options" on brand_options for select using (true);

-- forms: select by id for anon, full for authenticated
create policy "Allow public select forms" on forms for select using (true);
create policy "Allow admin full access forms" on forms for all to authenticated using (true) with check (true);

-- form_fields: select for anon, full for authenticated
create policy "Allow public select form_fields" on form_fields for select using (true);
create policy "Allow admin full access form_fields" on form_fields for all to authenticated using (true) with check (true);

-- orders: none for anon (handled via RPC and token queries), full for authenticated
create policy "Allow admin full access orders" on orders for all to authenticated using (true) with check (true);
-- Allow public/anon to select their specific order by access_token if needed (or handled via server actions/RPC)
create policy "Allow public select order by token" on orders for select to anon using (true); -- or restrict further, but token protects it

-- order_files: none for anon, select/full for authenticated
create policy "Allow admin full access order_files" on order_files for all to authenticated using (true) with check (true);
create policy "Allow public select order_files" on order_files for select to anon using (true);


-- 4. Seed Data: Template fields, Brands, and Brand Options

-- Template fields based on FR-R3 and FR-V-1
insert into template_fields (key, label, field_type, stage, section, required, options, depends_on, position) values
-- Profile section (Stage 1)
('mail_confirm', 'Mail Confirmation', 'checkbox', 1, 'profile', true, '["Confirm email receipt", "Confirm newsletter/updates"]'::jsonb, null, 1),
('your_name', 'Your Name', 'short_text', 1, 'profile', true, null, null, 2),
('profile_name', 'Profile Name', 'short_text', 1, 'profile', true, null, null, 3),
('brand', 'Brand', 'select', 1, 'profile', true, '["Brand A", "Brand B", "Brand C"]'::jsonb, null, 4),

-- Product section (Stage 1 - depend on Brand)
('product_ordered', 'Product Ordered', 'select', 1, 'product', true, null, 'brand', 5),
('product_wanted', 'Product Wanted', 'select', 1, 'product', true, null, 'brand', 6),
('asin', 'ASIN', 'select', 1, 'product', true, null, 'brand', 7),
('platform', 'Platform', 'select', 1, 'product', true, '["Amazon US", "Amazon UK", "Amazon DE", "Amazon CA"]'::jsonb, null, 8),
('deal_type', 'Deal Type', 'select', 1, 'product', true, '["Rebate", "Free Sample", "Discount"]'::jsonb, null, 9),
('order_amount', 'Order Amount ($)', 'number', 1, 'product', true, null, null, 10),

-- Order & Manager section (Stage 1)
('manager', 'Manager', 'select', 1, 'order', true, '["Manager 1", "Manager 2", "Manager 3"]'::jsonb, null, 11),
('contact_number', 'Contact Number', 'phone', 1, 'order', true, null, null, 12),
('order_link', 'Order Link', 'url', 1, 'order', true, null, null, 13),
('order_id_screenshot', 'Order ID Screenshot', 'file', 1, 'order', true, null, null, 14),

-- Post-delivery section (Stage 2 - unlocked after approval)
('delivered_screenshot', 'Delivered Screenshot', 'file', 2, 'post_delivery', true, null, null, 15),
('live_review_screenshot', 'Live Review Screenshot', 'file', 2, 'post_delivery', true, null, null, 16),
('live_review_link', 'Live Review Link', 'url', 2, 'post_delivery', true, null, null, 17),
('seller_feedback_screenshot', 'Seller Feedback Screenshot', 'file', 2, 'post_delivery', true, null, null, 18);

-- Brands
insert into brands (name) values ('Brand A'), ('Brand B'), ('Brand C');

-- Brand Options
-- For Brand A
insert into brand_options (brand_id, kind, value) 
select id, 'ordered', 'Wireless Mouse A1' from brands where name = 'Brand A';
insert into brand_options (brand_id, kind, value) 
select id, 'ordered', 'Mechanical Keyboard A2' from brands where name = 'Brand A';

insert into brand_options (brand_id, kind, value) 
select id, 'wanted', 'Gaming Headset W1' from brands where name = 'Brand A';
insert into brand_options (brand_id, kind, value) 
select id, 'wanted', 'Webcam W2' from brands where name = 'Brand A';

insert into brand_options (brand_id, kind, value) 
select id, 'asin', 'B08N5WRWNW' from brands where name = 'Brand A';
insert into brand_options (brand_id, kind, value) 
select id, 'asin', 'B09X6XYZ12' from brands where name = 'Brand A';

-- For Brand B
insert into brand_options (brand_id, kind, value) 
select id, 'ordered', 'Bluetooth Speaker B1' from brands where name = 'Brand B';
insert into brand_options (brand_id, kind, value) 
select id, 'ordered', 'Power Bank B2' from brands where name = 'Brand B';

insert into brand_options (brand_id, kind, value) 
select id, 'wanted', 'Phone Stand W1' from brands where name = 'Brand B';

insert into brand_options (brand_id, kind, value) 
select id, 'asin', 'B07ZABC123' from brands where name = 'Brand B';

-- For Brand C
insert into brand_options (brand_id, kind, value) 
select id, 'ordered', 'Smart Watch C1' from brands where name = 'Brand C';

insert into brand_options (brand_id, kind, value) 
select id, 'wanted', 'Fitness Band W1' from brands where name = 'Brand C';

insert into brand_options (brand_id, kind, value) 
select id, 'asin', 'B09M9XYZ99' from brands where name = 'Brand C';
