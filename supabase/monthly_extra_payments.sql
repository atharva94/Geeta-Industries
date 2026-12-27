-- Run once after monthly_expense_checklist.sql. Back up existing data first.
begin;

alter table public.monthly_expense_payments
  alter column item_id drop not null,
  add column description text,
  add column scope text,
  add constraint monthly_payment_kind check (
    (item_id is not null and description is null and scope is null)
    or
    (item_id is null and description is not null
      and char_length(btrim(description)) between 1 and 200
      and scope is not null and scope in ('business', 'personal'))
  );

commit;
