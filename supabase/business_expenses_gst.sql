-- Run once after business_companies.sql. Existing order GST status stays unknown.
begin;

alter table public.orders add column gst_status text check (gst_status in ('gst', 'cash'));

create table public.business_expenses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id),
  description text not null check (char_length(btrim(description)) between 1 and 300),
  amount numeric(12,2) not null check (amount > 0 and amount <= 999999999.99),
  category text not null check (category in ('Rent', 'Utilities', 'Labour', 'Transport', 'Equipment', 'Other')),
  entry_date date not null default current_date,
  created_at timestamptz not null default now()
);

create index business_expenses_owner on public.business_expenses(owner_id);
alter table public.business_expenses enable row level security;
revoke all on public.business_expenses from anon, authenticated;
grant select, insert, delete on public.business_expenses to authenticated;

create policy "Owner reads business expenses" on public.business_expenses for select to authenticated
  using (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));
create policy "Owner records business expenses" on public.business_expenses for insert to authenticated
  with check (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));
create policy "Owner deletes business expenses" on public.business_expenses for delete to authenticated
  using (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));

commit;
