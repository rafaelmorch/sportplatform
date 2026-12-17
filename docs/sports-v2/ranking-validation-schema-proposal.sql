-- PROPOSAL ONLY. Do not execute before approval and access review.
-- A paid registration is NOT proof that a race was completed.
-- Explicit human/device verification is required for ranking points.
create table if not exists public.sports_v2_verified_participations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.app_events(id),
  user_id uuid not null references auth.users(id),
  registration_id uuid references public.app_event_registrations(id),
  participation_mode text not null check (participation_mode in ('in_person','virtual')),
  status text not null default 'pending' check (status in ('pending','validated','rejected','revoked')),
  activity_provider text,
  provider_activity_id text,
  activity_started_at timestamptz,
  activity_distance_m numeric,
  validation_source text,
  validated_at timestamptz,
  validated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (event_id, user_id),
  constraint validated_requires_evidence check (
    status <> 'validated' or (validated_at is not null and validation_source is not null)
  )
);
create unique index if not exists sports_v2_unique_provider_activity
  on public.sports_v2_verified_participations(activity_provider,provider_activity_id)
  where activity_provider is not null and provider_activity_id is not null;
create index if not exists sports_v2_verified_status_date
  on public.sports_v2_verified_participations(status,validated_at);
alter table public.sports_v2_verified_participations enable row level security;
revoke all on public.sports_v2_verified_participations from anon, authenticated;
-- No public global user/fitness activity access. A backend endpoint must publish
-- only leaderboard-safe fields after verifying authorization and consent.
-- Trusted server must enforce activity time window, distance threshold,
-- ownership, duplicate activities, refunds/revocations and reviewer privileges.
