lock table public.running_event_payments in access exclusive mode;
do $$
begin
  if exists (select 1 from public.running_event_payments) then
    raise exception 'Payment rows exist; reconcile them before changing the registration price';
  end if;
end $$;
alter table public.running_event_payments
  drop constraint running_event_payments_subtotal_cents_check,
  drop constraint running_event_payments_tax_cents_check,
  drop constraint running_event_payments_total_cents_check,
  alter column subtotal_cents set default 8441,
  alter column tax_cents set default 549,
  alter column total_cents set default 8990,
  add constraint running_event_payments_subtotal_cents_check check (subtotal_cents = 8441),
  add constraint running_event_payments_tax_cents_check check (tax_cents = 549),
  add constraint running_event_payments_total_cents_check check (total_cents = 8990);
