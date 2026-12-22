-- Run after schema.sql, including on existing installations.
begin;

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) > 0 and char_length(name) <= 120),
  company text not null default '' check (char_length(company) <= 160),
  phone text not null check (
    char_length(phone) <= 30 and phone ~ '^[+]?[0-9(). -]+$'
    and char_length(regexp_replace(phone, '[^0-9]', '', 'g')) between 7 and 15
  ),
  email text not null default '' check (
    char_length(email) <= 254 and (email = '' or email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$')
  ),
  service text not null check (service in ('Precision machining', 'Screws, shafts & rollers', 'Fabrication & machine spares', 'Other')),
  material text not null default '' check (char_length(material) <= 120),
  quantity text not null default '' check (char_length(quantity) <= 80),
  requirements text not null check (char_length(btrim(requirements)) > 0 and char_length(requirements) <= 4000),
  status text not null default 'New' check (status in ('New', 'Reviewed', 'Closed')),
  created_at timestamptz not null default now()
);

create index inquiries_created on public.inquiries(created_at desc, id desc);
alter table public.inquiries enable row level security;
revoke all on public.inquiries from anon, authenticated;

-- Visitors can submit only form fields, not IDs, timestamps or review status.
grant insert (name, company, phone, email, service, material, quantity, requirements) on public.inquiries to anon, authenticated;
grant select on public.inquiries to authenticated;
grant update (status) on public.inquiries to authenticated;

create policy "Visitors submit inquiries" on public.inquiries
  for insert to anon, authenticated with check (status = 'New');
create policy "Owner reads inquiries" on public.inquiries
  for select to authenticated
  using (exists (select 1 from public.app_owners where user_id = (select auth.uid())));
create policy "Owner reviews inquiries" on public.inquiries
  for update to authenticated
  using (exists (select 1 from public.app_owners where user_id = (select auth.uid())))
  with check (exists (select 1 from public.app_owners where user_id = (select auth.uid())));

commit;
