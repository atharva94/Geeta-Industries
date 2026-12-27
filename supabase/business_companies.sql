-- Run once after schema.sql. Existing orders and transactions are preserved.
begin;

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id),
  name text not null check (char_length(btrim(name)) between 1 and 200),
  contact_person text not null default '' check (char_length(contact_person) <= 200),
  phone text not null default '' check (char_length(phone) <= 50),
  email text not null default '' check (char_length(email) <= 254),
  address text not null default '' check (char_length(address) <= 1000),
  created_at timestamptz not null default now(),
  unique (id, owner_id)
);

create unique index companies_owner_name on public.companies (owner_id, lower(btrim(name)));
alter table public.companies enable row level security;
revoke all on public.companies from anon, authenticated;
grant select, insert, update on public.companies to authenticated;

create policy "Owner reads companies" on public.companies for select to authenticated
  using (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));
create policy "Owner creates companies" on public.companies for insert to authenticated
  with check (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));
create policy "Owner edits companies" on public.companies for update to authenticated
  using (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())))
  with check (owner_id = (select auth.uid()) and exists (select 1 from public.app_owners where user_id = (select auth.uid())));

alter table public.orders add column company_id uuid;
alter table public.orders add column work_location text not null default '' check (char_length(work_location) <= 500);

insert into public.companies (owner_id, name)
select distinct on (owner_id, lower(btrim(client))) owner_id, btrim(client)
from public.orders
order by owner_id, lower(btrim(client)), btrim(client);

update public.orders as orders
set company_id = companies.id
from public.companies as companies
where orders.owner_id = companies.owner_id
  and lower(btrim(orders.client)) = lower(btrim(companies.name));

alter table public.orders alter column company_id set not null;
alter table public.orders add constraint orders_company_owner_fkey
  foreign key (company_id, owner_id) references public.companies(id, owner_id);
create index orders_company_owner on public.orders (company_id, owner_id);

commit;
