-- PROPOSTA NÃO APLICADA: revisar regras financeiras e segurança antes de executar.
-- Sports V2 referrals. No commission rates are assumed.
create table if not exists public.sports_referral_links (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references auth.users(id),
  referred_id uuid not null unique references auth.users(id),
  created_at timestamptz not null default now(),
  constraint sports_referral_not_self check (referrer_id <> referred_id)
);
create index if not exists sports_referral_links_referrer_idx on public.sports_referral_links(referrer_id);
-- Prevent cycles and enforce nine-generation maximum in a trusted server-side transaction
-- before inserting links. Do not expose direct writes to app clients.

create table if not exists public.sports_referral_attributions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.app_events(id),
  referred_id uuid not null references auth.users(id),
  referrer_id uuid not null references auth.users(id),
  registration_reference text not null,
  status text not null default 'pending' check (status in ('pending','confirmed','refunded','void')),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  unique(event_id, registration_reference),
  constraint sports_attribution_not_self check (referrer_id <> referred_id)
);
create index if not exists sports_referral_attributions_referrer_idx on public.sports_referral_attributions(referrer_id);

create table if not exists public.sports_referral_commission_ledger (
  id uuid primary key default gen_random_uuid(),
  attribution_id uuid not null references public.sports_referral_attributions(id),
  beneficiary_id uuid not null references auth.users(id),
  generation smallint not null check (generation between 1 and 9),
  amount_cents bigint not null,
  currency text not null default 'USD',
  status text not null check (status in ('pending','earned','reversed','paid')),
  created_at timestamptz not null default now(),
  unique(attribution_id,beneficiary_id,generation,status)
);
create index if not exists sports_referral_ledger_beneficiary_idx on public.sports_referral_commission_ledger(beneficiary_id);

alter table public.sports_referral_links enable row level security;
alter table public.sports_referral_attributions enable row level security;
alter table public.sports_referral_commission_ledger enable row level security;
revoke all on public.sports_referral_links from anon, authenticated;
revoke all on public.sports_referral_attributions from anon, authenticated;
revoke all on public.sports_referral_commission_ledger from anon, authenticated;
grant select on public.sports_referral_links to authenticated;
grant select on public.sports_referral_attributions to authenticated;
grant select on public.sports_referral_commission_ledger to authenticated;

create policy "referral links own direct referrals" on public.sports_referral_links
for select to authenticated using ((select auth.uid()) = referrer_id);
create policy "referral attribution own" on public.sports_referral_attributions
for select to authenticated using ((select auth.uid()) = referrer_id);
create policy "referral ledger own" on public.sports_referral_commission_ledger
for select to authenticated using ((select auth.uid()) = beneficiary_id);

-- Intentionally no client insert/update/delete policies.
-- A trusted backend must verify paid registration, attribution, idempotency,
-- generation limits, refunds, and commission schedule before writing.
-- Do not activate commission generation until rates, eligibility, and legal review.
