lock table public.running_event_payments in access exclusive mode;
do $$
begin
  if exists (select 1 from public.running_event_payments) then
    raise exception 'Payment rows exist; do not change event price constraints without reconciliation';
  end if;
end $$;
alter table public.running_event_payments
  drop constraint running_event_payments_subtotal_cents_check,
  drop constraint running_event_payments_tax_cents_check,
  drop constraint running_event_payments_total_cents_check,
  alter column subtotal_cents set default 8990,
  alter column tax_cents set default 584,
  alter column total_cents set default 9574,
  add constraint running_event_payments_subtotal_cents_check check (subtotal_cents = 8990),
  add constraint running_event_payments_tax_cents_check check (tax_cents = 584),
  add constraint running_event_payments_total_cents_check check (total_cents = 9574);
