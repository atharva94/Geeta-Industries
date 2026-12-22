-- Run once in the Supabase SQL Editor. Create the owner in Authentication first.
create table public.app_owners (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.app_owners enable row level security;
revoke all on public.app_owners from anon, authenticated;
grant select on public.app_owners to authenticated;
create policy "Owners can verify their own membership" on public.app_owners
  for select to authenticated using (user_id = (select auth.uid()));

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  client text not null check (char_length(btrim(client)) between 1 and 200),
  value numeric(12,2) not null check (value between 0 and 999999999.99),
  status text not null default 'New' check (status in ('New', 'In progress', 'Completed', 'Cancelled')),
  order_date date not null default current_date,
  due_date date,
  notes text not null default '' check (char_length(notes) <= 4000),
  created_at timestamptz not null default now(),
  unique (id, owner_id)
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null,
  owner_id uuid not null default auth.uid() references auth.users(id),
  type text not null check (type in ('payment', 'expense')),
  amount numeric(12,2) not null check (amount > 0 and amount <= 999999999.99),
  description text not null check (char_length(btrim(description)) between 1 and 300),
  category text not null check (category in ('Customer payment', 'Material', 'Labour', 'Machining', 'Transport', 'Welding', 'Utilities', 'Other')),
  entry_date date not null default current_date,
  created_at timestamptz not null default now(),
  foreign key (order_id, owner_id) references public.orders(id, owner_id) on delete cascade
);

create index orders_owner_created on public.orders(owner_id, created_at desc);
create index transactions_order_owner on public.transactions(order_id, owner_id);
create index transactions_owner on public.transactions(owner_id);

alter table public.orders enable row level security;
alter table public.transactions enable row level security;

revoke all on public.orders, public.transactions from anon, authenticated;
grant select, insert, update on public.orders to authenticated;
grant select, insert, delete on public.transactions to authenticated;

create policy "Owner reads orders" on public.orders for select to authenticated
  using (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));
create policy "Owner creates orders" on public.orders for insert to authenticated
  with check (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));
create policy "Owner edits orders" on public.orders for update to authenticated
  using (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())))
  with check (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));

create policy "Owner reads transactions" on public.transactions for select to authenticated
  using (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));
create policy "Owner records transactions" on public.transactions for insert to authenticated
  with check (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));
create policy "Owner deletes transactions" on public.transactions for delete to authenticated
  using (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));

-- Replace with the UUID shown for your owner under Authentication > Users, then run:
-- insert into public.app_owners (user_id) values ('YOUR-OWNER-USER-UUID');
