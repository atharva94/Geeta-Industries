-- Run once after business_expenses_gst.sql.
begin;

create table public.monthly_expense_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id),
  name text not null check (char_length(btrim(name)) between 1 and 200),
  scope text not null check (scope in ('business', 'personal')),
  default_amount numeric(12,2) not null check (default_amount > 0 and default_amount <= 999999999.99),
  start_month date not null check (extract(day from start_month) = 1),
  created_at timestamptz not null default now(),
  unique (id, owner_id)
);

create table public.monthly_expense_targets (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null,
  owner_id uuid not null default auth.uid() references auth.users(id),
  month date not null check (extract(day from month) = 1),
  amount numeric(12,2) not null check (amount > 0 and amount <= 999999999.99),
  unique (item_id, owner_id, month),
  foreign key (item_id, owner_id) references public.monthly_expense_items(id, owner_id) on delete cascade
);

create table public.monthly_expense_payments (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null,
  owner_id uuid not null default auth.uid() references auth.users(id),
  month date not null check (extract(day from month) = 1),
  amount numeric(12,2) not null check (amount > 0 and amount <= 999999999.99),
  entry_date date not null default current_date,
  created_at timestamptz not null default now(),
  foreign key (item_id, owner_id) references public.monthly_expense_items(id, owner_id)
);

create index monthly_expense_items_owner on public.monthly_expense_items(owner_id);
create index monthly_expense_targets_owner on public.monthly_expense_targets(owner_id);
create index monthly_expense_payments_owner on public.monthly_expense_payments(owner_id);
alter table public.monthly_expense_items enable row level security;
alter table public.monthly_expense_targets enable row level security;
alter table public.monthly_expense_payments enable row level security;
revoke all on public.monthly_expense_items, public.monthly_expense_targets, public.monthly_expense_payments from anon, authenticated;
grant select, insert, delete on public.monthly_expense_items to authenticated;
grant select, insert, update on public.monthly_expense_targets to authenticated;
grant select, insert, delete on public.monthly_expense_payments to authenticated;

create policy "Owner reads monthly items" on public.monthly_expense_items for select to authenticated
  using (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));
create policy "Owner creates monthly items" on public.monthly_expense_items for insert to authenticated
  with check (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));
create policy "Owner deletes monthly items" on public.monthly_expense_items for delete to authenticated
  using (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));
create policy "Owner reads monthly targets" on public.monthly_expense_targets for select to authenticated
  using (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));
create policy "Owner creates monthly targets" on public.monthly_expense_targets for insert to authenticated
  with check (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));
create policy "Owner edits monthly targets" on public.monthly_expense_targets for update to authenticated
  using (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())))
  with check (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));
create policy "Owner reads monthly payments" on public.monthly_expense_payments for select to authenticated
  using (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));
create policy "Owner records monthly payments" on public.monthly_expense_payments for insert to authenticated
  with check (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));
create policy "Owner deletes monthly payments" on public.monthly_expense_payments for delete to authenticated
  using (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));

commit;
