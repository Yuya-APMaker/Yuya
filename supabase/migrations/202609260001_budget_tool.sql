begin;

create extension if not exists "pgcrypto";

alter table public.diagnoses
  add column if not exists annual_interest_rate numeric,
  add column if not exists repayment_years integer,
  add column if not exists monthly_living_expenses numeric,
  add column if not exists life_insurance_cost numeric,
  add column if not exists car_insurance_cost numeric,
  add column if not exists other_fixed_cost numeric,
  add column if not exists budget_simulation jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'diagnoses_annual_interest_rate_check' and conrelid = 'public.diagnoses'::regclass) then
    alter table public.diagnoses add constraint diagnoses_annual_interest_rate_check
      check (annual_interest_rate is null or annual_interest_rate between 0 and 20) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'diagnoses_repayment_years_check' and conrelid = 'public.diagnoses'::regclass) then
    alter table public.diagnoses add constraint diagnoses_repayment_years_check
      check (repayment_years is null or repayment_years between 1 and 50) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'diagnoses_monthly_living_expenses_check' and conrelid = 'public.diagnoses'::regclass) then
    alter table public.diagnoses add constraint diagnoses_monthly_living_expenses_check
      check (monthly_living_expenses is null or monthly_living_expenses between 0 and 10000000) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'diagnoses_life_insurance_cost_check' and conrelid = 'public.diagnoses'::regclass) then
    alter table public.diagnoses add constraint diagnoses_life_insurance_cost_check
      check (life_insurance_cost is null or life_insurance_cost between 0 and 10000000) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'diagnoses_car_insurance_cost_check' and conrelid = 'public.diagnoses'::regclass) then
    alter table public.diagnoses add constraint diagnoses_car_insurance_cost_check
      check (car_insurance_cost is null or car_insurance_cost between 0 and 10000000) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'diagnoses_other_fixed_cost_check' and conrelid = 'public.diagnoses'::regclass) then
    alter table public.diagnoses add constraint diagnoses_other_fixed_cost_check
      check (other_fixed_cost is null or other_fixed_cost between 0 and 10000000) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'diagnoses_budget_simulation_object_check' and conrelid = 'public.diagnoses'::regclass) then
    alter table public.diagnoses add constraint diagnoses_budget_simulation_object_check
      check (budget_simulation is null or jsonb_typeof(budget_simulation) = 'object') not valid;
  end if;
end
$$;

alter table public.diagnoses enable row level security;
revoke all on table public.diagnoses from public, anon, authenticated;
grant all on table public.diagnoses to service_role;

drop policy if exists "service role can manage diagnoses" on public.diagnoses;
create policy "service role can manage diagnoses"
on public.diagnoses
for all
using (auth.role() = 'service_role')
with check (auth.role() = 'service_role');

create table if not exists public.conversion_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  event_name text not null check (
    event_name in ('diagnosis_start', 'diagnosis_complete', 'result_view', 'fp_cta_view', 'fp_cta_click')
  ),
  session_id text not null check (
    length(session_id) between 8 and 128 and session_id ~* '^(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|session-[0-9]{10,}-[a-z0-9]{6,32})$'
  ),
  diagnosis_ref text check (
    diagnosis_ref is null or (
      length(diagnosis_ref) between 8 and 128 and diagnosis_ref ~* '^(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|local-[0-9]{10,})$'
    )
  ),
  metadata jsonb not null default '{}'::jsonb check (
    jsonb_typeof(metadata) = 'object'
    and (metadata - array['source', 'placement', 'persisted', 'version']) = '{}'::jsonb
    and (not (metadata ? 'source') or metadata->>'source' in ('instagram', 'direct', 'other', 'unknown'))
    and (not (metadata ? 'placement') or metadata->>'placement' in ('result', 'sticky', 'detail'))
    and (not (metadata ? 'persisted') or jsonb_typeof(metadata->'persisted') = 'boolean')
    and (not (metadata ? 'version') or (
      length(metadata->>'version') <= 32 and metadata->>'version' ~ '^[A-Za-z0-9._-]+$'
    ))
  )
);

create index if not exists conversion_events_created_at_idx
  on public.conversion_events (created_at desc);
create index if not exists conversion_events_event_created_at_idx
  on public.conversion_events (event_name, created_at desc);
create index if not exists conversion_events_session_created_at_idx
  on public.conversion_events (session_id, created_at asc);

alter table public.conversion_events enable row level security;

revoke all on table public.conversion_events from public, anon, authenticated;
grant all on table public.conversion_events to service_role;

comment on table public.conversion_events is
  'Minimal product funnel events. Do not store household, financial, contact, or free-text data.';
comment on column public.conversion_events.metadata is
  'Allowlisted non-PII context only: source, placement, persisted, and version.';

commit;
